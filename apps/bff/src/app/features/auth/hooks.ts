import { useContext } from 'react';
import { AuthContext } from './auth-context';
import { requirePermission } from './require-permission';
import { Action, Resource } from '@zaminnegar/api/permissions';

/**
 * A hook that returns a function to check if the current user has the specified permission for a given resource and action.
 * @returns A function that takes a resource and an action, and returns a boolean indicating whether the current user has the specified permission.
 */
export const usePermissions = function usePermissions() {
  return (resource: Resource, action: Action) =>
    requirePermission(useContext(AuthContext), resource, action);
};
