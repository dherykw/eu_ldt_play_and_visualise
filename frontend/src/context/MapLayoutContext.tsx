// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import { createContext, useContext } from 'react';

interface MapLayoutContextType {
  setIsMapLayout: (value: boolean) => void;
}

export const MapLayoutContext = createContext<MapLayoutContextType>({
  setIsMapLayout: () => {},
});

export const useMapLayout = () => useContext(MapLayoutContext);
