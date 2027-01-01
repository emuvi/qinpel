import { AskConstantly, AskStream, IssuedAnswer, IssuedQuestion, StreamKind } from "qin_soul";
import { QinTalkerUtl } from "./qin-talker-utl";

/**
 * Polling and streaming helpers for issued server questions.
 * These helpers translate async answer callbacks into completion, constant-poll, and line-stream workflows.
 */
export class QinTalkerUtlAux {
    private readonly _qinTalkerUtl: QinTalkerUtl;

    /** Creates issued-question helpers backed by a utility talker. */
    public constructor(qinTalkerUtl: QinTalkerUtl) {
        this._qinTalkerUtl = qinTalkerUtl;
    }

    /**
     * Polls a question first with askIsDone=true until the server reports completion,
     * then submits the original question once and resolves with its final answer.
     * Requests are retried every 700 ms while the first polling answer is incomplete.
     */
    public askWhenDone(question: IssuedQuestion): Promise<IssuedAnswer> {
        return new Promise<IssuedAnswer>((resolve, reject) => {
            const questionIsDone = {
                token: question.token,
                askIsDone: true,
            } as IssuedQuestion;
            const askIsDone = () => {
                this._qinTalkerUtl
                    .askIssued(questionIsDone)
                    .then((answer) => {
                        if (answer.isDone) {
                            this._qinTalkerUtl
                                .askIssued(question)
                                .then((res) => resolve(res))
                                .catch((err) => reject(err));
                        } else {
                            setTimeout((_) => askIsDone(), 700);
                        }
                    })
                    .catch((err) => reject(err));
            };
            askIsDone();
        });
    }

    /**
     * Polls the supplied issued question every 700 ms and forwards each answer to process.onReceive.
     * process.stop can terminate future polls; onError receives transport/answer failures.
     * Stopping is checked after callbacks, so a callback can stop the next scheduled request.
     */
    public askConstantly(question: IssuedQuestion, process: AskConstantly) {
        const ask = () => {
            this._qinTalkerUtl
                .askIssued(question)
                .then((answer) => {
                    if (process.onReceive) {
                        process.onReceive(answer);
                    }
                    if (!process.stop) {
                        setTimeout((_) => ask(), 700);
                    }
                })
                .catch((err) => {
                    if (process.onError) {
                        process.onError(err);
                    }
                    if (!process.stop) {
                        setTimeout((_) => ask(), 700);
                    }
                });
        };
        ask();
    }

    /** Starts polling stdout line chunks for the supplied stream reader. */
    public readStreamOut(reader: AskStream) {
        this.readStream(StreamKind.Out, reader);
    }

    /** Starts polling stderr line chunks for the supplied stream reader. */
    public readStreamErr(reader: AskStream) {
        this.readStream(StreamKind.Err, reader);
    }

    /**
     * Polls a process stream by line range, advancing from the last received out-line count.
     * Each request asks for a bounded chunk, callbacks receive newly delivered lines, and polling
     * continues every 70 ms until the server reports done and the local offset reaches response size.
     * Errors are forwarded once to reader.onError and do not schedule another poll.
     */
    public readStream(kind: StreamKind, reader: AskStream) {
        let from = 0;
        const ask = () => {
            let question: IssuedQuestion = null;
            if (kind === StreamKind.Err) {
                question = {
                    token: reader.token,
                    askIsDone: true,
                    askErrLinesFrom: from,
                    askErrLinesUntil: from + reader.chunks,
                    askErrLinesSize: true,
                };
            } else if (kind === StreamKind.Out) {
                question = {
                    token: reader.token,
                    askIsDone: true,
                    askOutLinesFrom: from,
                    askOutLinesUntil: from + reader.chunks,
                    askOutLinesSize: true,
                };
            }
            this._qinTalkerUtl
                .askIssued(question)
                .then((res) => {
                    let finished = false;
                    let got = 0;
                    if (res.outLinesFrom) {
                        if (reader.onReceive) {
                            res.outLinesFrom.forEach((line) => {
                                reader.onReceive(line);
                            });
                        }
                        got = res.outLinesFrom.length;
                    }
                    from = from + got;
                    console.log(res.isDone, from, res.outLinesSize);
                    if (res.isDone && from >= res.outLinesSize) {
                        finished = true;
                        if (reader.onFinish) {
                            reader.onFinish(res.outLinesSize);
                        }
                    }
                    if (!finished) {
                        setTimeout((_) => ask(), 70);
                    }
                })
                .catch((err) => {
                    if (reader.onError) {
                        reader.onError(err);
                    }
                });
        };
        ask();
    }
}
