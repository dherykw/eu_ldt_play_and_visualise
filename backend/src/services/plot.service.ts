import { DataLayer } from '@models/dataLayer.model';
import { Plot } from '@models/plot.model';

export async function createPlotService(
  body: any,
  dataLayerId: string,
  userId: string
) {
  const transaction = await DataLayer.sequelize!.transaction();

  try {
    const dataLayer = await DataLayer.findByPk(dataLayerId);

    if (!dataLayer) {
      throw new Error('DataLayer not found');
    }

    const plot = await Plot.create(
      {
        name: body.name,
        association_type: body.associationType,
        plot_type: body.plotType,
        owner_id: userId,
        configuration: body.configuration,
        data_layer_id: dataLayerId,
      },
      { transaction }
    );
    await transaction.commit();

    return plot.dataValues;
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}
