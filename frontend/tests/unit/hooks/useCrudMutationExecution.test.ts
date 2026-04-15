// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { renderHook } from '@testing-library/react';
import { useRef } from 'react';
import { useCrudMutationExecution } from '../../../src/hooks/crud/useCrudMutationExecution';
import { CRUD_STATE as CS } from '../../../src/crud/crudReducer';

interface TestModel {
  id: string;
  name: string;
}

interface TestFormData {
  name: string;
}

describe('useCrudMutationExecution', () => {
  const mockCreate = jest.fn();
  const mockUpdate = jest.fn();
  const mockRemove = jest.fn();

  const mutationFunctions = {
    create: mockCreate,
    update: mockUpdate,
    remove: mockRemove,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should execute create mutation when status is SAVING_NEW', async () => {
    const formData: TestFormData = { name: 'New Item' };

    renderHook(() => {
      const mutationTriggeredRef = useRef(false);
      useCrudMutationExecution({
        status: CS.SAVING_NEW,
        isMutating: true,
        form: formData,
        current: undefined,
        targetId: undefined,
        mutationFunctions,
        mutationTriggeredRef,
      });
    });

    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(mockCreate).toHaveBeenCalledWith(formData);
  });

  it('should execute update mutation when status is SAVING_EDIT', async () => {
    const formData: TestFormData = { name: 'Updated Item' };
    const current: TestModel = { id: '123', name: 'Old Item' };

    renderHook(() => {
      const mutationTriggeredRef = useRef(false);
      useCrudMutationExecution({
        status: CS.SAVING_EDIT,
        isMutating: true,
        form: formData,
        current,
        targetId: undefined,
        mutationFunctions,
        mutationTriggeredRef,
      });
    });

    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(mockUpdate).toHaveBeenCalledWith('123', formData);
  });

  it('should execute delete mutation when status is DELETING', async () => {
    const current: TestModel = { id: '456', name: 'Item to Delete' };

    renderHook(() => {
      const mutationTriggeredRef = useRef(false);
      useCrudMutationExecution({
        status: CS.DELETING,
        isMutating: true,
        form: undefined,
        current,
        targetId: '456',
        mutationFunctions,
        mutationTriggeredRef,
      });
    });

    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(mockRemove).toHaveBeenCalledWith('456');
  });

  it('should use dataTransformer when provided for create', async () => {
    const formData: TestFormData = { name: 'New Item' };
    const transformedData = { name: 'TRANSFORMED: New Item' };
    const dataTransformer = jest.fn(() => transformedData);

    renderHook(() => {
      const mutationTriggeredRef = useRef(false);
      useCrudMutationExecution({
        status: CS.SAVING_NEW,
        isMutating: true,
        form: formData,
        current: undefined,
        targetId: undefined,
        mutationFunctions,
        mutationTriggeredRef,
        dataTransformer,
      });
    });

    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(dataTransformer).toHaveBeenCalledWith(formData);
    expect(mockCreate).toHaveBeenCalledWith(transformedData);
  });

  it('should use dataTransformer when provided for update', async () => {
    const formData: TestFormData = { name: 'Updated Item' };
    const current: TestModel = { id: '123', name: 'Old Item' };
    const transformedData = { name: 'TRANSFORMED: Updated Item' };
    const dataTransformer = jest.fn(() => transformedData);

    renderHook(() => {
      const mutationTriggeredRef = useRef(false);
      useCrudMutationExecution({
        status: CS.SAVING_EDIT,
        isMutating: true,
        form: formData,
        current,
        targetId: undefined,
        mutationFunctions,
        mutationTriggeredRef,
        dataTransformer,
      });
    });

    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(dataTransformer).toHaveBeenCalledWith(formData);
    expect(mockUpdate).toHaveBeenCalledWith('123', transformedData);
  });

  it('should not execute mutation if isMutating is false', () => {
    const formData: TestFormData = { name: 'New Item' };

    renderHook(() => {
      const mutationTriggeredRef = useRef(false);
      useCrudMutationExecution({
        status: CS.SAVING_NEW,
        isMutating: false,
        form: formData,
        current: undefined,
        targetId: undefined,
        mutationFunctions,
        mutationTriggeredRef,
      });
    });

    expect(mockCreate).not.toHaveBeenCalled();
  });

  it('should not execute mutation if mutationTriggeredRef is already true', () => {
    const formData: TestFormData = { name: 'New Item' };

    renderHook(() => {
      const mutationTriggeredRef = useRef(true);
      useCrudMutationExecution({
        status: CS.SAVING_NEW,
        isMutating: true,
        form: formData,
        current: undefined,
        targetId: undefined,
        mutationFunctions,
        mutationTriggeredRef,
      });
    });

    expect(mockCreate).not.toHaveBeenCalled();
  });

  it('should not execute mutation when status does not trigger mutation', () => {
    renderHook(() => {
      const mutationTriggeredRef = useRef(false);
      useCrudMutationExecution({
        status: CS.IDLE,
        isMutating: true,
        form: undefined,
        current: undefined,
        targetId: undefined,
        mutationFunctions,
        mutationTriggeredRef,
      });
    });

    expect(mockCreate).not.toHaveBeenCalled();
    expect(mockUpdate).not.toHaveBeenCalled();
    expect(mockRemove).not.toHaveBeenCalled();
  });
});
