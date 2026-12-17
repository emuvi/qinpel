const assert = require("node:assert/strict");
const fs = require("node:fs");
const Module = require("node:module");
const path = require("node:path");
const test = require("node:test");
const ts = require("typescript");

function loadSource(name, dependencies) {
    const filename = path.resolve(__dirname, "..", "src", name + ".ts");
    const source = fs.readFileSync(filename, "utf8");
    const code = ts.transpileModule(source, {
        compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 }
    }).outputText;
    const loaded = new Module(filename, module);
    loaded.filename = filename;
    loaded.paths = module.paths;
    loaded.require = (id) => {
        if (Object.prototype.hasOwnProperty.call(dependencies, id)) {
            return dependencies[id];
        }
        throw new Error("Unexpected dependency: " + id);
    };
    loaded._compile(code, filename);
    return loaded.exports;
}

const { QinTalkerBas } = loadSource("qin-talker-bas", {
    qin_soul: { QinBody: { getTextLines: (text) => text.trim().split("\n") } }
});

function makeClient() {
    const calls = [];
    let response = { dataJdbc: { name: "test", url: "jdbc:test" } };
    let failure;
    const axios = {};
    for (const method of ["get", "post", "put", "delete"]) {
        axios[method] = (...args) => {
            calls.push({ method, args });
            return failure ? Promise.reject(failure) : Promise.resolve({ data: response });
        };
    }
    const dependencies = {
        axios: { default: axios },
        "./qin-talker-bas": { QinTalkerBas },
        "./qin-talker-mig-types": {},
        "./qin-talker-mig-aux": { QinTalkerMigAux: class {} }
    };
    for (const suffix of ["app", "cmd", "dir", "giz", "mig", "reg", "utl", "way"]) {
        const className = "QinTalker" + suffix[0].toUpperCase() + suffix.slice(1);
        dependencies["./qin-talker-" + suffix] = { [className]: class {} };
    }
    const { QinTalker } = loadSource("qin-talker", dependencies);
    const talker = new QinTalker({
        getAxiosConfig: (headers = {}) => ({
            headers: { ...headers, "Qinpel-Token": "token", "Accept-Language": "pt-BR" }
        })
    });
    return {
        talker,
        calls,
        setResponse: (value) => { response = value; },
        setFailure: (value) => { failure = value; }
    };
}

test("base operations use the backend methods, paths, payloads and authenticated config", async () => {
    const { talker, calls, setResponse } = makeClient();
    const base = { dataJdbc: { name: "São Paulo #1", url: "jdbc:test" } };
    const encoded = "/base/S%C3%A3o%20Paulo%20%231";

    setResponse("one\ntwo\n");
    assert.deepEqual(await talker.bas.list(), ["one", "two"]);
    setResponse([base]);
    assert.deepEqual(await talker.bas.getAll(), [base]);
    setResponse(base);
    assert.equal(await talker.bas.get("São Paulo #1"), base);
    assert.equal(await talker.bas.create(base), base);
    assert.equal(await talker.bas.update("São Paulo #1", base), base);
    assert.equal(await talker.bas.delete("São Paulo #1"), base);
    assert.deepEqual(calls.map(({ method, args }) => [method, args[0]]), [
        ["get", "/list/base"], ["get", "/base"], ["get", encoded],
        ["post", "/base"], ["put", encoded], ["delete", encoded]
    ]);
    for (const index of [3, 4]) {
        assert.equal(calls[index].args[1], base);
        assert.equal(calls[index].args[2].headers["Content-Type"], "application/json");
    }
    for (const call of calls) {
        const config = call.args[call.args.length - 1];
        assert.equal(config.headers["Qinpel-Token"], "token");
        assert.equal(config.headers["Accept-Language"], "pt-BR");
    }
});

test("invalid item names do not address another endpoint", async () => {
    const { talker, calls } = makeClient();
    for (const name of ["", "  ", ".", "..", "one/two"]) {
        await assert.rejects(talker.bas.get(name), /Invalid base name/);
        await assert.rejects(talker.bas.update(name, {}), /Invalid base name/);
        await assert.rejects(talker.bas.delete(name), /Invalid base name/);
    }
    assert.equal(calls.length, 0);
});

test("backend errors propagate without losing their response", async () => {
    const { talker, setFailure } = makeClient();
    const error = { response: { status: 409, data: { errorCode: "BASE_ALREADY_EXISTS" } } };
    setFailure(error);
    for (const action of [
        () => talker.bas.getAll(), () => talker.bas.get("test"),
        () => talker.bas.create({}), () => talker.bas.update("test", {}),
        () => talker.bas.delete("test")
    ]) {
        await assert.rejects(action(), (actual) => actual === error);
    }
});

test("POST and PUT retain body content-type selection and explicit headers", async () => {
    const { talker, calls } = makeClient();
    await talker._post("/post", "text");
    await talker._put("/put", "text", { "Content-Type": "application/custom" });
    await talker._put("/upload", new FormData());
    assert.equal(calls[0].args[2].headers["Content-Type"], "text/plain");
    assert.equal(calls[1].args[2].headers["Content-Type"], "application/custom");
    assert.equal(calls[2].args[2].headers["Content-Type"], "multipart/form-data");
});
