// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import {
  crudReducer,
  getInitialState,
  CRUD_STATE,
  CRUD_ACTION_TYPE,
} from '../../../src/crud/crudReducer';
import type {
  CrudState,
  CrudAction,
  CrudStateType,
  Identifiable,
} from '../../../src/crud/crudReducer';

interface MockItem extends Identifiable {
  id: string;
  name: string;
  value?: number;
}

interface MockFormData {
  name: string;
  valueInput?: string;
}

const createInitialState = (
  status?: CrudStateType,
  items: MockItem[] = [],
  hasKanbanView: boolean = false,
): CrudState<MockItem, MockFormData> => {
  const initialState = getInitialState<MockItem, MockFormData>(status, items, hasKanbanView);
  return initialState;
};

describe('crudReducer', () => {
  it('should return initial IDLE state by default', () => {
    const initialState = createInitialState();
    expect(initialState.status).toBe(CRUD_STATE.IDLE);
    expect(initialState.shouldLoadList).toBe(false);
    expect(initialState.isMutating).toBe(false);
    expect(initialState.items).toEqual([]);
    expect(initialState.viewMode).toBe('list');
    expect(initialState.hasKanbanView).toBe(false); // Default initialization
  });

  it('should return initial state with hasKanbanView true if specified', () => {
    const initialState = getInitialState<MockItem, MockFormData>(CRUD_STATE.IDLE, [], true);
    expect(initialState.hasKanbanView).toBe(true);
    expect(initialState.viewMode).toBe('list');
  });

  it('should return initial LOADING state if specified', () => {
    const initialState = createInitialState(CRUD_STATE.LOADING);
    expect(initialState.status).toBe(CRUD_STATE.LOADING);
    expect(initialState.shouldLoadList).toBe(true);
  });

  describe('LOAD_REQ', () => {
    const action: CrudAction<MockItem, MockFormData> = { type: CRUD_ACTION_TYPE.LOAD_REQ };

    it('should transition to LOADING from IDLE', () => {
      const initialState = createInitialState(CRUD_STATE.IDLE);
      const newState = crudReducer(initialState, action);
      expect(newState.status).toBe(CRUD_STATE.LOADING);
      expect(newState.shouldLoadList).toBe(true);
    });

    it('should transition to LOADING from LIST_VIEW (reload)', () => {
      const initialState = createInitialState(CRUD_STATE.LIST_VIEW, [{ id: '1', name: 'Test' }]);
      const newState = crudReducer(initialState, action);
      expect(newState.status).toBe(CRUD_STATE.LOADING);
      expect(newState.shouldLoadList).toBe(true);
    });

    it('should not change state if already LOADING and shouldLoadList is true', () => {
      const initialState = createInitialState(CRUD_STATE.LOADING);
      const newState = crudReducer(initialState, action);
      expect(newState).toEqual(initialState);
    });
  });

  describe('LOAD_OK', () => {
    it('should transition to LIST_VIEW with items', () => {
      const initialState = createInitialState(CRUD_STATE.LOADING);
      const items: MockItem[] = [{ id: '1', name: 'Item 1' }];
      const action: CrudAction<MockItem, MockFormData> = {
        type: CRUD_ACTION_TYPE.LOAD_OK,
        payload: items,
      };
      const newState = crudReducer(initialState, action);
      expect(newState.status).toBe(CRUD_STATE.LIST_VIEW);
      expect(newState.items).toEqual(items);
      expect(newState.shouldLoadList).toBe(false);
    });

    it('should transition to EMPTY_VIEW if payload is empty', () => {
      const initialState = createInitialState(CRUD_STATE.LOADING);
      const action: CrudAction<MockItem, MockFormData> = {
        type: CRUD_ACTION_TYPE.LOAD_OK,
        payload: [],
      };
      const newState = crudReducer(initialState, action);
      expect(newState.status).toBe(CRUD_STATE.EMPTY_VIEW);
      expect(newState.items).toEqual([]);
      expect(newState.shouldLoadList).toBe(false);
    });
  });

  describe('LOAD_ERR', () => {
    it('should transition to LOAD_ERROR without storing the error payload', () => {
      const initialState = createInitialState(CRUD_STATE.LOADING);
      const action: CrudAction<MockItem, MockFormData> = {
        type: CRUD_ACTION_TYPE.LOAD_ERR,
      };
      const newState = crudReducer(initialState, action);
      expect(newState.status).toBe(CRUD_STATE.LOAD_ERROR);
      expect(newState.shouldLoadList).toBe(false);
    });
  });

  describe('NEW_FORM_REQ', () => {
    it('should transition to FORM_NEW and clear relevant fields', () => {
      const initialState: CrudState<MockItem, MockFormData> = {
        ...createInitialState(CRUD_STATE.LIST_VIEW),
        current: { id: '1', name: 'Old Current' },
        targetId: '1',
        form: { name: 'Old Form' },
      };
      const action: CrudAction<MockItem, MockFormData> = {
        type: CRUD_ACTION_TYPE.NEW_FORM_REQ,
      };
      const newState = crudReducer(initialState, action);
      expect(newState.status).toBe(CRUD_STATE.FORM_NEW);
      expect(newState.current).toBeUndefined();
      expect(newState.targetId).toBeUndefined();
      expect(newState.form).toBeUndefined();
    });
  });

  describe('EDIT_FORM_REQ', () => {
    it('should transition to FORM_EDIT and set current and targetId', () => {
      const initialState = createInitialState(CRUD_STATE.LIST_VIEW);
      const itemToEdit: MockItem = { id: 'edit1', name: 'Edit Me' };
      const action: CrudAction<MockItem, MockFormData> = {
        type: CRUD_ACTION_TYPE.EDIT_FORM_REQ,
        payload: itemToEdit,
      };
      const newState = crudReducer(initialState, action);
      expect(newState.status).toBe(CRUD_STATE.FORM_EDIT);
      expect(newState.current).toEqual(itemToEdit);
      expect(newState.targetId).toBe(itemToEdit.id);
      expect(newState.form).toBeUndefined();
    });
  });

  describe('FORM_UPDATE', () => {
    it('should update form data', () => {
      const initialState = createInitialState(CRUD_STATE.FORM_NEW);
      const formData: MockFormData = { name: 'Updated Name' };
      const action: CrudAction<MockItem, MockFormData> = {
        type: CRUD_ACTION_TYPE.FORM_UPDATE,
        payload: formData,
      };
      const newState = crudReducer(initialState, action);
      expect(newState.form).toEqual(formData);
    });
  });

  describe('SAVE_NEW_REQ', () => {
    const action: CrudAction<MockItem, MockFormData> = { type: CRUD_ACTION_TYPE.SAVE_NEW_REQ };
    it('should transition to SAVING_NEW if not mutating', () => {
      const initialState = createInitialState(CRUD_STATE.FORM_NEW);
      const newState = crudReducer(initialState, action);
      expect(newState.status).toBe(CRUD_STATE.SAVING_NEW);
      expect(newState.isMutating).toBe(true);
    });
    it('should not change state if already mutating', () => {
      const initialState: CrudState<MockItem, MockFormData> = {
        ...createInitialState(CRUD_STATE.FORM_NEW),
        isMutating: true,
      };
      const newState = crudReducer(initialState, action);
      expect(newState).toEqual(initialState);
    });
  });

  describe('SAVE_EDIT_REQ', () => {
    const action: CrudAction<MockItem, MockFormData> = {
      type: CRUD_ACTION_TYPE.SAVE_EDIT_REQ,
    };
    it('should transition to SAVING_EDIT if not mutating', () => {
      const initialState: CrudState<MockItem, MockFormData> = {
        ...createInitialState(CRUD_STATE.FORM_EDIT),
        targetId: 'edit1',
        current: { id: 'edit1', name: 'item' },
      };
      const newState = crudReducer(initialState, action);
      expect(newState.status).toBe(CRUD_STATE.SAVING_EDIT);
      expect(newState.isMutating).toBe(true);
    });

    it('should not change state if already mutating', () => {
      const initialState: CrudState<MockItem, MockFormData> = {
        ...createInitialState(CRUD_STATE.FORM_EDIT),
        isMutating: true,
        targetId: 'edit1',
        current: { id: 'edit1', name: 'item' },
      };
      const newState = crudReducer(initialState, action);
      expect(newState).toEqual(initialState);
    });
  });

  describe('DELETE_CONFIRM_REQ', () => {
    it('should transition to CONFIRM_DEL and set targetId', () => {
      const initialState = createInitialState(CRUD_STATE.LIST_VIEW);
      const action: CrudAction<MockItem, MockFormData> = {
        type: CRUD_ACTION_TYPE.DELETE_CONFIRM_REQ,
        payload: { id: 'del1' },
      };
      const newState = crudReducer(initialState, action);
      expect(newState.status).toBe(CRUD_STATE.CONFIRM_DEL);
      expect(newState.targetId).toBe('del1');
    });
  });

  describe('DELETE_REQ', () => {
    const action: CrudAction<MockItem, MockFormData> = { type: CRUD_ACTION_TYPE.DELETE_REQ };
    it('should transition to DELETING if not mutating and targetId is set', () => {
      const initialState: CrudState<MockItem, MockFormData> = {
        ...createInitialState(CRUD_STATE.CONFIRM_DEL),
        targetId: 'del1',
      };
      const newState = crudReducer(initialState, action);
      expect(newState.status).toBe(CRUD_STATE.DELETING);
      expect(newState.isMutating).toBe(true);
    });

    it('should not change state if already mutating', () => {
      const initialState: CrudState<MockItem, MockFormData> = {
        ...createInitialState(CRUD_STATE.CONFIRM_DEL),
        targetId: 'del1',
        isMutating: true,
      };
      const newState = crudReducer(initialState, action);
      expect(newState).toEqual(initialState);
    });

    it('should not change state if targetId is not set', () => {
      const initialState = createInitialState(CRUD_STATE.CONFIRM_DEL);
      const newState = crudReducer(initialState, action);
      expect(newState).toEqual(initialState);
    });
  });

  describe('OP_SUCCESS', () => {
    const operations: Array<'create' | 'edit' | 'delete'> = ['create', 'edit', 'delete'];
    operations.forEach((op) => {
      it(`should reset mutating and form fields on ${op} success`, () => {
        const initialState: CrudState<MockItem, MockFormData> = {
          ...createInitialState(
            (() => {
              if (op === 'create') return CRUD_STATE.SAVING_NEW;
              if (op === 'edit') return CRUD_STATE.SAVING_EDIT;
              return CRUD_STATE.DELETING;
            })(),
          ),
          isMutating: true,
          current: { id: '1', name: 'Current' },
          targetId: '1',
          form: { name: 'Form Data' },
        };
        const action: CrudAction<MockItem, MockFormData> = {
          type: CRUD_ACTION_TYPE.OP_SUCCESS,
          operation: op,
        };
        const newState = crudReducer(initialState, action);
        expect(newState.isMutating).toBe(false);
        expect(newState.current).toBeUndefined();
        expect(newState.targetId).toBeUndefined();
        expect(newState.form).toBeUndefined();
        expect(newState.status).toBe(CRUD_STATE.LOADING);
        expect(newState.shouldLoadList).toBe(true);
      });
    });
  });

  describe('OP_ERROR', () => {
    it('should transition to NEW_ERROR on create failure', () => {
      const initialState = createInitialState(CRUD_STATE.SAVING_NEW);
      const action: CrudAction<MockItem, MockFormData> = {
        type: CRUD_ACTION_TYPE.OP_ERROR,
        operation: 'create',
      };
      const newState = crudReducer(initialState, action);
      expect(newState.status).toBe(CRUD_STATE.NEW_ERROR);
      expect(newState.isMutating).toBe(false);
    });

    it('should transition to EDIT_ERROR on edit failure', () => {
      const initialState: CrudState<MockItem, MockFormData> = {
        ...createInitialState(CRUD_STATE.SAVING_EDIT),
        targetId: 'edit1',
      };
      const action: CrudAction<MockItem, MockFormData> = {
        type: CRUD_ACTION_TYPE.OP_ERROR,
        operation: 'edit',
      };
      const newState = crudReducer(initialState, action);
      expect(newState.status).toBe(CRUD_STATE.EDIT_ERROR);
      expect(newState.isMutating).toBe(false);
      expect(newState.targetId).toBe('edit1');
    });

    it('should transition to DEL_ERROR on delete failure', () => {
      const initialState: CrudState<MockItem, MockFormData> = {
        ...createInitialState(CRUD_STATE.DELETING),
        targetId: 'del1',
      };
      const action: CrudAction<MockItem, MockFormData> = {
        type: CRUD_ACTION_TYPE.OP_ERROR,
        operation: 'delete',
      };
      const newState = crudReducer(initialState, action);
      expect(newState.status).toBe(CRUD_STATE.CONFIRM_DEL);
      expect(newState.isMutating).toBe(false);
      expect(newState.targetId).toBe('del1');
    });
  });

  describe('FORM_CLOSE', () => {
    const getBaseFormState = (): CrudState<MockItem, MockFormData> => ({
      ...createInitialState(CRUD_STATE.FORM_NEW),
      current: { id: '1', name: 'Current' },
      targetId: '1',
      form: { name: 'Form Data' },
      isMutating: true,
    });

    it('should transition to LOADING if reload is true', () => {
      const action: CrudAction<MockItem, MockFormData> = {
        type: CRUD_ACTION_TYPE.FORM_CLOSE,
        reload: true,
      };
      const newState = crudReducer(getBaseFormState(), action);
      expect(newState.status).toBe(CRUD_STATE.LOADING);
      expect(newState.shouldLoadList).toBe(true);
      expect(newState.current).toBeUndefined();
      expect(newState.targetId).toBeUndefined();
      expect(newState.form).toBeUndefined();
      expect(newState.isMutating).toBe(false);
    });

    it('should transition to LOADING if reload is false and items exist', () => {
      const stateWithItems = {
        ...getBaseFormState(),
        items: [{ id: '1', name: 'Item' }],
      };
      const action: CrudAction<MockItem, MockFormData> = {
        type: CRUD_ACTION_TYPE.FORM_CLOSE,
        reload: false,
      };
      const newState = crudReducer(stateWithItems, action);
      expect(newState.status).toBe(CRUD_STATE.LOADING); // Changed to LOADING
      expect(newState.shouldLoadList).toBe(true);
      expect(newState.isMutating).toBe(false);
    });

    it('should transition to LOADING if reload is false and items are empty', () => {
      const stateWithEmptyItems = { ...getBaseFormState(), items: [] };
      const action: CrudAction<MockItem, MockFormData> = {
        type: CRUD_ACTION_TYPE.FORM_CLOSE,
        reload: false,
      };
      const newState = crudReducer(stateWithEmptyItems, action);
      expect(newState.status).toBe(CRUD_STATE.LOADING); // Should be LOADING
      expect(newState.shouldLoadList).toBe(true); // Should be true
      expect(newState.isMutating).toBe(false);
    });

    it('should transition to LOADING if reload is false and items are undefined (fallback)', () => {
      const testStateWithUndefinedItems: CrudState<MockItem, MockFormData> = {
        ...getBaseFormState(),
        items: undefined as unknown as MockItem[],
      };
      const action: CrudAction<MockItem, MockFormData> = {
        type: CRUD_ACTION_TYPE.FORM_CLOSE,
        reload: false,
      };
      const newState = crudReducer(testStateWithUndefinedItems, action);
      expect(newState.status).toBe(CRUD_STATE.LOADING);
      expect(newState.shouldLoadList).toBe(true);
      expect(newState.isMutating).toBe(false);
    });

    it('should transition to LOADING if reload is undefined and items exist (cancel from form)', () => {
      const stateWithItems = {
        ...getBaseFormState(),
        items: [{ id: '1', name: 'Item' }],
      };
      const action: CrudAction<MockItem, MockFormData> = {
        type: CRUD_ACTION_TYPE.FORM_CLOSE,
        reload: undefined, // Test with undefined reload
      };
      const newState = crudReducer(stateWithItems, action);
      expect(newState.status).toBe(CRUD_STATE.LOADING);
      expect(newState.shouldLoadList).toBe(true);
      expect(newState.isMutating).toBe(false);
    });

    it('should transition to LOADING if reload is undefined and items are empty (cancel from form)', () => {
      const stateWithEmptyItems = { ...getBaseFormState(), items: [] };
      const action: CrudAction<MockItem, MockFormData> = {
        type: CRUD_ACTION_TYPE.FORM_CLOSE,
        reload: undefined, // Test with undefined reload
      };
      const newState = crudReducer(stateWithEmptyItems, action);
      expect(newState.status).toBe(CRUD_STATE.LOADING);
      expect(newState.shouldLoadList).toBe(true);
      expect(newState.isMutating).toBe(false);
    });
  });

  describe('DELETE_CONFIRM_CANCEL', () => {
    const action: CrudAction<MockItem, MockFormData> = {
      type: CRUD_ACTION_TYPE.DELETE_CONFIRM_CANCEL,
    };
    it('should transition to LOADING if items exist', () => {
      const initialState: CrudState<MockItem, MockFormData> = {
        ...createInitialState(CRUD_STATE.CONFIRM_DEL, [{ id: '1', name: 'Item' }]),
        targetId: 'del1',
      };
      const newState = crudReducer(initialState, action);
      expect(newState.status).toBe(CRUD_STATE.LOADING);
      expect(newState.shouldLoadList).toBe(true);
      expect(newState.targetId).toBeUndefined();
    });

    it('should transition to LOADING if items are empty', () => {
      const initialState: CrudState<MockItem, MockFormData> = {
        ...createInitialState(CRUD_STATE.CONFIRM_DEL, []),
        targetId: '1', // Changed to '1' for consistency with other tests
      };
      const newState = crudReducer(initialState, action);
      expect(newState.status).toBe(CRUD_STATE.LOADING);
      expect(newState.shouldLoadList).toBe(true);
      expect(newState.targetId).toBeUndefined();
    });

    it('should transition to LOADING if items are undefined (fallback)', () => {
      const testStateWithUndefinedItems: CrudState<MockItem, MockFormData> = {
        ...createInitialState(CRUD_STATE.CONFIRM_DEL),
        items: undefined as unknown as MockItem[],
        targetId: 'del1',
      };
      const newState = crudReducer(testStateWithUndefinedItems, action);
      expect(newState.status).toBe(CRUD_STATE.LOADING);
      expect(newState.shouldLoadList).toBe(true);
      expect(newState.targetId).toBeUndefined();
    });
  });

  describe('TOGGLE_VIEW', () => {
    const action: CrudAction<MockItem, MockFormData> = {
      type: CRUD_ACTION_TYPE.TOGGLE_VIEW,
    };

    it("should toggle viewMode from 'list' to 'kanban' when hasKanbanView is true", () => {
      const initialState = createInitialState(CRUD_STATE.LIST_VIEW, [], true);
      const newState = crudReducer(initialState, action);
      expect(newState.viewMode).toBe('kanban');
    });

    it("should toggle viewMode from 'kanban' to 'list' when hasKanbanView is true", () => {
      const initialState: CrudState<MockItem, MockFormData> = {
        ...createInitialState(CRUD_STATE.LIST_VIEW, [], true),
        viewMode: 'kanban',
      };
      const newState = crudReducer(initialState, action);
      expect(newState.viewMode).toBe('list');
    });

    it("should not toggle viewMode to 'kanban' if hasKanbanView is false (stays 'list')", () => {
      const initialState = createInitialState(CRUD_STATE.LIST_VIEW, [], false);
      const newState = crudReducer(initialState, action);
      expect(newState.viewMode).toBe('list');
    });

    it("should toggle viewMode from 'kanban' to 'list' if hasKanbanView is false (resets to 'list')", () => {
      const initialState: CrudState<MockItem, MockFormData> = {
        ...createInitialState(CRUD_STATE.LIST_VIEW, [], true),
        viewMode: 'kanban',
      };
      // Simulate hasKanbanView becoming false dynamically (e.g., component unmounts)
      const stateWithKanbanViewFalse: CrudState<MockItem, MockFormData> = {
        ...initialState,
        hasKanbanView: false,
      };
      const newState = crudReducer(stateWithKanbanViewFalse, action);
      expect(newState.viewMode).toBe('list');
    });
  });
});
