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
  readonly isLoading: boolean;
  readonly content: React.ReactElement;
  readonly translation: (key: string) => string;
}

export default function MapSummaryDialog({
  open,
  onClose,
  isLoading,
  content,
  translation,
}: MapSummaryDialogProps) {
  return (
    <PVDialog
      open={open}
      title={translation('domains.maps.summary.title')}
      content={content}
      buttons={[
        {
          text: translation('common.close'),
          variants: { type: 'primary', scope: 'export' },
          onClick: onClose,
        },
      ]}
      variants={{ scope: 'export' }}
    />
  );
}
