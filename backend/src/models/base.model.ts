import SequelizePkg from 'sequelize';
import { Sequelize } from 'sequelize';

const { Model } = SequelizePkg;

export abstract class BaseModel<
  TAttributes extends {},
  TCreationAttributes extends {}
> extends Model<TAttributes, TCreationAttributes> {
  static initialize?(sequelize: Sequelize): void;
  static associate?(models: Record<string, typeof BaseModel<any, any>>): void;
}
