# QinSunTel

QinSunTel is a lightweight native C workstation agent designed to run locally on **Qinpel** users' machines (*Quick Interface to Power Intelligence* / **Pointel** information platform). Its goal is to enable local execution of operations on user workstations for technical support, operational assistance, informational workflows, and distributed systems management coordinated by the Qinpel platform.

## Platform Architecture

In the Qinpel ecosystem, distributed workstation management responsibilities are split across four components:

* **QinSunTel** (Workstation Agent): Lightweight local agent running on users' machines to maintain machine identity and execute local operations orchestrated by the platform.
* **[`qin_sunset`](../qin_sunset)** (Backend): Server hosting the `TEL` module (`/tel/*`) to track registered agent nodes (`serves_tel.sdb` / `tel_uid`) and coordinate backend services, authorization, and distributed operations.
* **[`qin_desk`](../qin_desk)** (Frontend & API Layer): Web desktop environment, application manager, and typed API client layer connecting user interfaces to backend services.
* **[`qia_abdesk`](../qia_abdesk)** (Administrative UI): User interface exposing Qinpel platform modules for support, technical/operational assistance, and administration.

## Current Implementation

Implemented in [`main.c`](./main.c), the initial agent provides node registration and liveness reporting:

* **Persistent UID**: Reads a unique identifier from the local `uid` file in the current working directory. If the file does not exist, it generates a UUID via Windows RPC (`UuidCreate` / `UuidToStringA`) and writes it atomically using `CREATE_NEW` so concurrent launches do not overwrite an existing `uid`.
* **Heartbeat Loop**: Issues `GET /tel/live?uid=<uid>` over WinHTTP (`id_call_tel_live/1.0`, no proxy), prints the response body to `stdout` (or WinHTTP/HTTP errors to `stderr`), and waits **1 hour** (`60 * 60 * 1000` ms) between requests.
* **Server Integration**: Requires [`qin_sunset`](../qin_sunset) running with `servesTel` enabled (`-t` / `--serves-tel` or `"servesTel": true` in `setup.json`), which persists the UID and UTC timestamp in its SQLite database (`serves_tel.sdb`, `tel_uid` table) and responds with `lived`.

## Compile-Time Configuration

The target endpoint and behavior are configured via constants at the top of [`main.c`](./main.c):

* `UID_FILE` (`"uid"`): Local file storing the persistent UUID
* `UID_SIZE` (`64`): Buffer size for the UID string
* `HOST` (`L"localhost"`): Target QinSunset host
* `PORT` (`8080`): Target QinSunset port
* `LIVE_PATH` (`L"/tel/live"`): Heartbeat endpoint path
* Interval: `60UL * 60UL * 1000UL` ms (1 hour)

## Project Structure

* [`CMakeLists.txt`](./CMakeLists.txt): CMake (>= 3.16) project building the `qin_suntel` executable and linking `rpcrt4` and `winhttp`
* [`main.c`](./main.c): Standalone C implementation (UID management and WinHTTP liveness loop)
* `uid`: Local persistent UUID file read or created in the working directory

## Build & Run

### Prerequisites

* **Windows** (`windows.h`, `rpc.h`, `winhttp.h`)
* **CMake** (>= 3.16) and a Windows C compiler (Clang, MinGW-w64, or MSVC)
* A reachable [`qin_sunset`](../qin_sunset) server with `servesTel` enabled

### Build

Run from inside `qin_suntel/`:

```bash
cmake -S . -B build
cmake --build build
```

### Run

Execute `build\qin_suntel.exe` (or `build\Debug\qin_suntel.exe` / `build\Release\qin_suntel.exe` when using multi-config generators such as MSVC) from the working directory where the `uid` file should be stored.
