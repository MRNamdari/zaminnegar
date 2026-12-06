import { useContext } from 'react';
import { AuthContext } from './auth-context';
import { requirePermission } from './require-permission';
import { Action, Resource } from '@zaminnegar/api/permissions';

/**
 * A hook that returns a function to check if the current user has the specified permission for a given resource and action.
 * @returns A function that takes a resource and an action, and returns a boolean indicating whether the current user has the specified permission.
 * @example
 * const can = usePermissions();
 * const canEdit = can('article', 'update');
 */

export function usePermissions() {
  return Can
};

/**
 * 
 * @param resource 
 * @param action 
 */
function Can(resource: Resource, action: Action): boolean
function Can(resource:Resource, actions: Action[]): boolean[]
function Can(resource: Resource, action: Action|Action[]):boolean|boolean[]{
const user = useContext(AuthContext);
return Array.isArray(action)
  ? requirePermission(user, resource, action)
  : requirePermission(user, resource, action);
}
