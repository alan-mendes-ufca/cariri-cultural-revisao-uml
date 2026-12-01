import { createRouter } from "next-connect";
import controller from "../../../../infra/controller.js";
import database from "../../../../infra/database.js";

function getHandler(request, response) {
  return response.status(200).json({
    updated_at: database.updatedAt(),
    dependencies: {
      database: {
        engine: "sqlite",
        version: database.sqliteVersion(),
      },
    },
  });
}

export default createRouter().use(controller.cors).get(getHandler).handler(controller.errorHandlers);
