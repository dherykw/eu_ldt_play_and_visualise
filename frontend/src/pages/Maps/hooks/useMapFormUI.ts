// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Diego Urseira
 *   Fernando Navarro Páez
 *   Luis Aviles
 *   Pablo Bruixola
 */
import { useState, useCallback } from 'react';

interface UseMapFormUIParams {
  isReadOnly: boolean;
}

interface UseMapFormUIReturn {
  isSidebarOpen: boolean;
  openSidebar: () => void;
  closeSidebar: () => void;

  expandedSections: Record<string, boolean>;
  toggleSection: (section: string) => void;

  activeSection: 'map' | 'layersPlots';
  showMapInformation: () => void;
  showLayersPlots: () => void;

  isSummaryDialogOpen: boolean;
  openSummaryDialog: () => void;
  closeSummaryDialog: () => void;

  featureProperties: Record<string, unknown> | undefined;
  handleFeatureClick: (props: GeoJSON.GeoJsonProperties | null) => void;
  closeDetailsPanel: () => void;
}

export function useMapFormUI({ isReadOnly }: UseMapFormUIParams): UseMapFormUIReturn {
  const [isSidebarOpen, setIsSidebarOpen] = useState(!isReadOnly);
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    layers: true,
    plots: true,
  });
  const [activeSection, setActiveSection] = useState<'map' | 'layersPlots'>('map');
  const [isSummaryDialogOpen, setIsSummaryDialogOpen] = useState(false);
  const [featureProperties, setFeatureProperties] = useState<Record<string, unknown> | undefined>(
    undefined,
  );

  const openSidebar = useCallback(() => {
    setIsSidebarOpen(true);
  }, []);

  const closeSidebar = useCallback(() => {
    setIsSidebarOpen(false);
  }, []);

  const toggleSection = useCallback((section: string) => {
    setExpandedSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  }, []);

  const showMapInformation = useCallback(() => {
    setActiveSection('map');
  }, []);

  const showLayersPlots = useCallback(() => {
    setActiveSection('layersPlots');
  }, []);

  const openSummaryDialog = useCallback(() => {
    setIsSummaryDialogOpen(true);
  }, []);

  const closeSummaryDialog = useCallback(() => {
    setIsSummaryDialogOpen(false);
  }, []);

  const handleFeatureClick = useCallback((props: GeoJSON.GeoJsonProperties | null) => {
    setFeatureProperties(props ?? undefined);
  }, []);

  const closeDetailsPanel = useCallback(() => {
    setFeatureProperties(undefined);
  }, []);

  return {
    isSidebarOpen,
    openSidebar,
    closeSidebar,
    expandedSections,
    toggleSection,
    activeSection,
    showMapInformation,
    showLayersPlots,
    isSummaryDialogOpen,
    openSummaryDialog,
    closeSummaryDialog,
    featureProperties,
    handleFeatureClick,
    closeDetailsPanel,
  };
}
