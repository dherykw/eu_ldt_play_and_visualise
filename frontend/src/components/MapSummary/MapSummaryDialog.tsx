// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Luis Aviles
 */
import PVDialog from '../PVDialog/PVDialog';

interface MapSummaryDialogProps {
  readonly open: boolean;
  readonly onClose: () => void;
  readonly content: React.ReactElement;
  readonly translation: (key: string) => string;
  readonly hasError?: boolean;
  readonly isLoading?: boolean;
}

export default function MapSummaryDialog({
  open,
  onClose,
  content,
  translation,
  hasError = false,
  isLoading,
}: MapSummaryDialogProps) {
  return (
    <PVDialog
      open={open}
      title={translation('maps.summary')}
      content={content}
      onClose={onClose}
      buttons={[]}
      variants={{ scope: hasError || isLoading ? 'compactSummary' : 'summary' }}
      data-testid="map-summary-dialog"
    />
  );
}
