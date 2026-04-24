// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Pablo Bruixola
 */
import { TFunction } from 'i18next';
import { createMapsPVActions } from '../../../../src/components/PVDataGrid/createMapsPVActions';

describe('createMapsPVActions', () => {
  const mockT: TFunction = ((key: string, defaultValue?: string) =>
    defaultValue ?? key) as TFunction;

  const mockRecord = { id: '1', name: 'Test Map' };

  describe('with all actions provided', () => {
    it('should return actions in the correct order: Open, Edit, Reports, Delete', () => {
      const onOpen = jest.fn();
      const onEdit = jest.fn();
      const onReports = jest.fn();
      const onRemove = jest.fn();

      const actions = createMapsPVActions(mockT, {
        onOpen,
        onEdit,
        onReports,
        onRemove,
      });

      expect(actions).toHaveLength(4);
      expect(actions[0].label).toBe('Open');
      expect(actions[1].label).toBe('Edit');
      expect(actions[2].label).toBe('Reports');
      expect(actions[3].label).toBe('Remove');
    });

    it('should call the correct callbacks when actions are clicked', () => {
      const onOpen = jest.fn();
      const onEdit = jest.fn();
      const onReports = jest.fn();
      const onRemove = jest.fn();

      const actions = createMapsPVActions(mockT, {
        onOpen,
        onEdit,
        onReports,
        onRemove,
      });

      actions[0].onClick(mockRecord);
      expect(onOpen).toHaveBeenCalledWith(mockRecord);

      actions[1].onClick(mockRecord);
      expect(onEdit).toHaveBeenCalledWith(mockRecord);

      actions[2].onClick(mockRecord);
      expect(onReports).toHaveBeenCalledWith(mockRecord);

      actions[3].onClick(mockRecord);
      expect(onRemove).toHaveBeenCalledWith(mockRecord);
    });
  });

  describe('with only Open action', () => {
    it('should return only Open action', () => {
      const onOpen = jest.fn();

      const actions = createMapsPVActions(mockT, {
        onOpen,
      });

      expect(actions).toHaveLength(1);
      expect(actions[0].label).toBe('Open');
    });

    it('should call onOpen with the record when clicked', () => {
      const onOpen = jest.fn();

      const actions = createMapsPVActions(mockT, { onOpen });
      actions[0].onClick(mockRecord);

      expect(onOpen).toHaveBeenCalledWith(mockRecord);
    });
  });

  describe('with only Edit action', () => {
    it('should return only Edit action', () => {
      const onEdit = jest.fn();

      const actions = createMapsPVActions(mockT, {
        onEdit,
      });

      expect(actions).toHaveLength(1);
      expect(actions[0].label).toBe('Edit');
    });
  });

  describe('with only Reports action', () => {
    it('should return only Reports action', () => {
      const onReports = jest.fn();

      const actions = createMapsPVActions(mockT, {
        onReports,
      });

      expect(actions).toHaveLength(1);
      expect(actions[0].label).toBe('Reports');
    });
  });

  describe('with only Delete action', () => {
    it('should return only Delete action', () => {
      const onRemove = jest.fn();

      const actions = createMapsPVActions(mockT, {
        onRemove,
      });

      expect(actions).toHaveLength(1);
      expect(actions[0].label).toBe('Remove');
    });
  });

  describe('with Edit and Reports actions', () => {
    it('should return Edit and Reports in correct order', () => {
      const onEdit = jest.fn();
      const onReports = jest.fn();

      const actions = createMapsPVActions(mockT, {
        onEdit,
        onReports,
      });

      expect(actions).toHaveLength(2);
      expect(actions[0].label).toBe('Edit');
      expect(actions[1].label).toBe('Reports');
    });
  });

  describe('with Edit and Delete actions', () => {
    it('should return Edit and Delete in correct order', () => {
      const onEdit = jest.fn();
      const onRemove = jest.fn();

      const actions = createMapsPVActions(mockT, {
        onEdit,
        onRemove,
      });

      expect(actions).toHaveLength(2);
      expect(actions[0].label).toBe('Edit');
      expect(actions[1].label).toBe('Remove');
    });
  });

  describe('with Reports and Delete actions', () => {
    it('should return Reports and Delete in correct order', () => {
      const onReports = jest.fn();
      const onRemove = jest.fn();

      const actions = createMapsPVActions(mockT, {
        onReports,
        onRemove,
      });

      expect(actions).toHaveLength(2);
      expect(actions[0].label).toBe('Reports');
      expect(actions[1].label).toBe('Remove');
    });
  });

  describe('with no actions provided', () => {
    it('should return empty array', () => {
      const actions = createMapsPVActions(mockT, {});

      expect(actions).toHaveLength(0);
    });
  });

  describe('with undefined actions', () => {
    it('should return empty array when all actions are undefined', () => {
      const actions = createMapsPVActions(mockT, {
        onOpen: undefined,
        onEdit: undefined,
        onReports: undefined,
        onRemove: undefined,
      });

      expect(actions).toHaveLength(0);
    });
  });

  describe('icon verification', () => {
    it('should have correct icons for each action', () => {
      const onOpen = jest.fn();
      const onEdit = jest.fn();
      const onReports = jest.fn();
      const onRemove = jest.fn();

      const actions = createMapsPVActions(mockT, {
        onOpen,
        onEdit,
        onReports,
        onRemove,
      });

      expect(actions[0].icon).toBeDefined();
      expect(actions[1].icon).toBeDefined();
      expect(actions[2].icon).toBeDefined();
      expect(actions[3].icon).toBeDefined();
    });
  });

  describe('translation keys', () => {
    it('should use correct translation keys with defaults', () => {
      const mockTWithTracking = jest.fn(
        (key: string, defaultValue?: string) => defaultValue ?? key,
      ) as unknown as TFunction;

      const onOpen = jest.fn();
      const onEdit = jest.fn();
      const onReports = jest.fn();
      const onRemove = jest.fn();

      createMapsPVActions(mockTWithTracking, {
        onOpen,
        onEdit,
        onReports,
        onRemove,
      });

      expect(mockTWithTracking).toHaveBeenCalledWith('common.open', 'Open');
      expect(mockTWithTracking).toHaveBeenCalledWith('common.edit', 'Edit');
      expect(mockTWithTracking).toHaveBeenCalledWith('common.reports', 'Reports');
      expect(mockTWithTracking).toHaveBeenCalledWith('common.remove', 'Remove');
    });
  });
});
