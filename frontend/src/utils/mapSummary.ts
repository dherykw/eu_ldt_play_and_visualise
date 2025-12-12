import { MapLayer } from '../models/maps.model';
import { PlotsModel } from '../models/plots.model';

export interface PlotMapSummary extends PlotsModel {
  dataLayerName: string;
}

export interface LayerMapSummary extends MapLayer {
  dataLayerName: string;
}
