import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import {pinoHttp} from "pino-http";
import router from "./router/index.js";
import log from "./config/log.js";
import handle_err, {not_found} from "./middleware/err.js";
import {check_token} from "./middleware/auth.js";
import {start_realtime} from "./realtime/socket.js";
import {check_secret} from "./services/auth.js";
import {db} from "./models/index.ts";

// a crash outside a request is logged before the process stops; its state can no longer be trusted
for (const event of ["uncaughtException", "unhandledRejection"]) {
    process.on(event, (err) => {
        log.fatal({err}, `Server stopped: ${event}`);
        process.exit(1);
    });
}

try {
    check_secret();
}
catch (err) {
    log.error(/** @type {Error} */ (err).message);
    process.exit(1);
}

const app = express();
app.disable("x-powered-by"); // no need to tell visitors what the server runs
const port = process.env.PORT || 3600;
const mongo_uri = process.env.MONGO_URI || "mongodb://localhost:27017/notes";

app.use(cors({origin: process.env.CLIENT_URL || "http://localhost:5174"}));
// an export file is bigger than one note; only a signed in user may send that much
app.use("/api/notes/import", check_token, express.json({limit: "10mb"}));
app.use(express.json({limit: "128kb"}));
app.use(express.urlencoded({extended: true}));
app.use(pinoHttp({logger: log}));

app.use("/api", router);
app.use("/api", not_found);
app.use(handle_err);

mongoose.connect(mongo_uri)
    // wait until the unique email index exists, before that two signups could save the same email
    .then(() => Promise.all(Object.values(db).map((/** @type {import("mongoose").Model<any>} */ m) => m.init())))
    .then(() => {
        log.info("MongoDB connected, indexes ready");
        const server = app.listen(port, (/** @type {Error | undefined} */ err) => {
            if (err) {
                log.error({err}, `Server could not start on port ${port}`);
                process.exit(1);
            }
            log.info(`Server is running on port ${port}.`);
        });
        start_realtime(server);
    })
    .catch((/** @type {unknown} */ err) => {
        log.error({err}, "MongoDB connection or index setup failed");
        process.exit(1);
    });