import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Action, Resource, Target } from '../permissions';
import { P1, P2, USER, registry } from '../testing/principal.fixture';
import { QueryScopeService, type QueryScope } from './query-scope';
import { ResourceAccessRegistry } from './resource-access';

const scopes = new QueryScopeService(registry());
const scope = (resource: Resource, grants: QueryScope['grants'], action = Action.read): QueryScope => ({ resource, action, userId: USER, grants });

describe('QueryScopeService.condition', () => {
  it('matches nothing without grants', () => {
    assert.equal(scopes.condition(scope(Resource.parcel, []), 'parcel').sql, 'FALSE');
  });

  it('matches everything for a system `any`', () => {
    assert.equal(scopes.condition(scope(Resource.parcel, [{ target: Target.any, projectIds: null }]), 'parcel').sql, 'TRUE');
  });

  it('limits `own` to the projects of the grant and to records that relate to the caller', () => {
    const { sql, params } = scopes.condition(scope(Resource.parcel, [{ target: Target.own, projectIds: [P1, P2] }]), 'parcel');
    assert.match(sql, /parcel\.project_id IN \(:\.\.\.parcelScopeProjects0\)/);
    assert.match(sql, /own_o\.user_id = :parcelScopeUser/);
    assert.ok(!sql.includes('NOT ('));
    assert.deepEqual(params, { parcelScopeUser: USER, parcelScopeProjects0: [P1, P2] });
  });

  it('negates the relation for `others`', () => {
    const { sql } = scopes.condition(scope(Resource.parcel, [{ target: Target.others, projectIds: [P1] }]), 'parcel');
    assert.match(sql, /AND NOT \(EXISTS/);
  });

  it('ORs grants of different targets, so a role holding own and others in different projects sees both', () => {
    const { sql } = scopes.condition(scope(Resource.parcel, [{ target: Target.own, projectIds: [P1] }, { target: Target.others, projectIds: [P2] }]), 'parcel');
    assert.match(sql, /\) OR \(/);
  });

  it('resolves the project of a share through its parcel, and uses the alias it is given', () => {
    const { sql } = scopes.condition(scope(Resource.ownership, [{ target: Target.own, projectIds: [P1] }]), 'ownership');
    assert.match(sql, /SELECT own_p\.project_id FROM parcels own_p WHERE own_p\.id = ownership\.parcel_id/);
    assert.match(sql, /own_o\.id = ownership\.owner_id/);
  });

  it('treats own as empty and others as everything for a resource without an own relation', () => {
    const bare = new QueryScopeService(new ResourceAccessRegistry());
    bare['registry'].register({ resource: Resource.region, table: 'regions', projectOf: (alias) => `${alias}.project_id` });
    assert.equal(bare.condition(scope(Resource.region, [{ target: Target.own, projectIds: [P1] }]), 'region').sql, 'FALSE');
    assert.match(bare.condition(scope(Resource.region, [{ target: Target.others, projectIds: [P1] }]), 'region').sql, /region\.project_id IN \(:\.\.\.regionScopeProjects0\)/);
  });

  it('relates records to their creator without losing records that have none', () => {
    const own = scopes.condition(scope(Resource.region, [{ target: Target.own, projectIds: [P1] }]), 'region').sql;
    assert.match(own, /COALESCE\(region\.created_by = :regionScopeUser, false\)/);
    const others = scopes.condition(scope(Resource.region, [{ target: Target.others, projectIds: [P1] }]), 'region').sql;
    assert.match(others, /NOT \(COALESCE\(region\.created_by = :regionScopeUser, false\)\)/); // a record with no creator is someone else's, not nobody's
  });

  it('keeps parameters of several scopes in one query apart', () => {
    const a = scopes.condition(scope(Resource.parcel, [{ target: Target.own, projectIds: [P1] }]), 'parcel');
    const b = scopes.condition(scope(Resource.ownership, [{ target: Target.own, projectIds: [P1] }]), 'ownership');
    assert.equal(Object.keys({ ...a.params, ...b.params }).length, 4);
  });

  it('refuses to turn state conditions into SQL instead of silently ignoring them', () => {
    assert.throws(() => scopes.condition(scope(Resource.document, [{ target: Target.own, projectIds: [P1] }], Action.update), 'document'), /state conditions/);
  });
});
