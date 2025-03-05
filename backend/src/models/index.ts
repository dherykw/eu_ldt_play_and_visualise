import { Dummy } from "./dummy.model";
import { sequelize } from "../config/db";

export const models = {
  Dummy,
};

export function initializeModels() {
  Object.values(models).forEach((model) => {
    if (typeof model.initialize === "function") {
      model.initialize(sequelize);
    }
  });
}

export default models;
