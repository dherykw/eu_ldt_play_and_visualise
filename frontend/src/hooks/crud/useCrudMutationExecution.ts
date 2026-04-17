// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Fernando Navarro Páez
 */
import { useEffect } from 'react';
import { getMutCmd } from '../../crud/crud.utils';
import type { UseCrudMutationExecutionParams } from './types';

export function useCrudMutationExecution<
  TModel extends { id: string },
  TFormData,
  TPayload = TFormData,
>(params: UseCrudMutationExecutionParams<TModel, TFormData, TPayload>): void {
  const {
    status,
    isMutating,
    form,
    current,
    targetId,
    mutationFunctions,
    mutationTriggeredRef,
    dataTransformer,
  } = params;

  useEffect(() => {
    const cmd = getMutCmd<TModel, TFormData>(
      status,
      form ?? undefined,
      current ?? undefined,
      targetId ?? undefined,
    );

    if (!isMutating || !cmd || mutationTriggeredRef.current) {
      return;
    }

    mutationTriggeredRef.current = true;

    const performMutation = async (): Promise<void> => {
      if (cmd.type === 'create') {
        const data = dataTransformer
          ? dataTransformer(cmd.args[0])
          : (cmd.args[0] as unknown as TPayload);
        await mutationFunctions.create(data);
      } else if (cmd.type === 'edit') {
        const data = dataTransformer
          ? dataTransformer(cmd.args[1])
          : (cmd.args[1] as unknown as TPayload);
        await mutationFunctions.update(cmd.args[0], data);
      } else if (cmd.type === 'delete') {
        await mutationFunctions.remove(cmd.args[0]);
      }
    };

    performMutation();
  }, [
    status,
    isMutating,
    form,
    current,
    targetId,
    mutationFunctions,
    mutationTriggeredRef,
    dataTransformer,
  ]);
}
