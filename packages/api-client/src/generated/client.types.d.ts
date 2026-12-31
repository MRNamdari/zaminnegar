export namespace Schemas {
  // <Schemas>
  export type ErrorResponseDto = {
    /**
     * Stable, machine-readable code
     */
    code: string;
    message: string;
    /**
     * Present on rate-limit errors (429): seconds until a retry can succeed
     */
    retryAfterSeconds?: number;
  };
  export type ValidationErrorResponseDto = {
    statusCode: number;
    /**
     * One message, or one per invalid property
     */
    message: string | Array<string>;
    error: string;
  };
  export type RegisterUserDto = {
    /**
     * Lower case letters, digits and "_"; not only digits, unless it is exactly 10 digits. Case-insensitive.
     */
    username: string;
    password: string;
    /**
     * Iranian mobile number in any common format; stored and returned as E.164 (`+989123456789`)
     */
    phone: string;
    /**
     * Never verified and never used to sign in
     */
    email?: string;
  };
  export type OtpDispatchResponseDto = {
    /**
     * The code stops working at this time
     */
    expiresAt: Date;
    /**
     * A new code can be requested from this time
     */
    resendAvailableAt: Date;
  };
  export type VerifyRegistrationDto = {
    /**
     * Iranian mobile number in any common format; stored and returned as E.164 (`+989123456789`)
     */
    phone: string;
    code: string;
  };
  export type LoginDto = {
    /**
     * Case-insensitive
     */
    username: string;
    password: string;
  };
  export type UserSummaryDto = { id: string; username: string; phone: string; email: string | null };
  export type SessionResponseDto = {
    user: UserSummaryDto;
    /**
     * The session ends here unless it is used before
     */
    idleExpiresAt: Date;
    /**
     * The session ends here no matter how active it is
     */
    absoluteExpiresAt: Date;
  };
  export type RoleScope = "system" | "project";
  export type RoleSummaryDto = {
    id: string;
    name: string;
    /**
     * Localized display label for predefined roles; null for custom roles
     */
    displayName: string | null;
    /**
     * Predefined (seeded) role
     */
    isSystem: boolean;
  };
  export type Resource =
    | "project"
    | "boundary"
    | "region"
    | "block"
    | "parcel"
    | "owner"
    | "ownership"
    | "document"
    | "ticket"
    | "member"
    | "role"
    | "user"
    | "audit";
  export type Action = "create" | "read" | "update" | "delete" | "invite" | "review" | "approve" | "reject" | "manage";
  /**
   * Which records: those that relate to the caller (`own`), those that do not (`others`), or all (`any`)
   */
  export type Target = "own" | "others" | "any";
  export type PermissionDto = { resource: Resource; action: Action; target: Target };
  export type CurrentRoleAssignmentDto = {
    scope: RoleScope;
    /**
     * The project the role is held in; null for the system role
     */
    projectId: string | null;
    role: RoleSummaryDto;
    permissions: Array<PermissionDto>;
  };
  export type CurrentMembershipDto = { projectId: string; role: RoleSummaryDto; permissions: Array<PermissionDto> };
  export type CurrentUserResponseDto = {
    id: string;
    username: string;
    phone: string;
    /**
     * Verified second phone number; null when there is none
     */
    secondaryPhone: string | null;
    email: string | null;
    /**
     * The project chosen with PUT /auth/session/project; null until chosen
     */
    activeProjectId: string | null;
    /**
     * The caller's owner record in the active project, if one exists
     */
    ownerId: string | null;
    /**
     * Every role the caller holds, in projects and on the system. `systemRole`, `systemPermissions` and `memberships` are views of this list
     */
    assignments: Array<CurrentRoleAssignmentDto>;
    systemRole: (RoleSummaryDto & (Record<string, unknown> | null)) | null;
    /**
     * Granted on every project
     */
    systemPermissions: Array<PermissionDto>;
    memberships: Array<CurrentMembershipDto>;
  };
  export type ForgotPasswordDto = {
    /**
     * Username, or phone number in any common Iranian format (normalised to E.164)
     */
    identifier: string;
  };
  export type ResetPasswordDto = {
    /**
     * The same username or phone number that requested the code
     */
    identifier: string;
    code: string;
    newPassword: string;
  };
  export type OtpLoginRequestDto = {
    /**
     * Case-insensitive. For owners it is the national id
     */
    username: string;
  };
  export type OtpLoginVerifyDto = {
    /**
     * The username the code was requested for
     */
    username: string;
    code: string;
  };
  export type LoginMethodsRequestDto = {
    /**
     * Case-insensitive username
     */
    username: string;
  };
  export type LoginMethodsResponseDto = {
    /**
     * Whether this account can sign in with a username and password
     */
    passwordAvailable: boolean;
    /**
     * Whether this account can sign in with a one-time code right now
     */
    otpAvailable: boolean;
  };
  export type SetActiveProjectDto = {
    /**
     * A project you are a member of (or can read at system level)
     */
    projectId: string;
  };
  export type ActiveProjectResponseDto = { projectId: string };
  export type AuditAction = "create" | "update" | "delete";
  export type AuditLogResponseDto = {
    id: string;
    createdAt: Date;
    /**
     * Who made the change; null when nobody did through the API
     */
    actorId: Record<string, unknown> | null;
    actorUsername: string | null;
    action: AuditAction;
    tableName: string;
    recordId: string;
    /**
     * The project the record belongs to, if any
     */
    projectId: Record<string, unknown> | null;
    /**
     * Per changed column `{ old, new }`; secrets are `[redacted]`, geometries an `md5:` fingerprint
     */
    changes: Record<string, Partial<{ old: unknown; new: unknown }>>;
    sessionId: Record<string, unknown> | null;
    ip: string | null;
    userAgent: string | null;
    requestId: string | null;
  };
  export type CreateProjectDto = { name: string; description?: string };
  export type ProjectResponseDto = {
    id: string;
    name: string;
    description: string;
    createdAt: Date;
    updatedAt: Date;
    ownersCount: number;
    regionsCount: number;
    blocksCount: number;
    parcelsCount: number;
  };
  export type UpdateProjectDto = Partial<{ name: string; description: string }>;
  export type MemberResponseDto = {
    projectId: string;
    userId: string;
    username: string;
    /**
     * Present only for yourself and for callers with system-level access
     */
    phone?: string;
    /**
     * Present only for yourself and for callers with system-level access
     */
    email?: string | null;
    roleId: string;
    roleName: string;
    /**
     * Localized display label for predefined roles; null for custom roles
     */
    roleDisplayName: string | null;
    roleIsSystem: boolean;
    createdAt: Date;
    updatedAt: Date;
  };
  export type ProjectInviteCandidateDto = { username: string };
  export type AddMemberDto = {
    /**
     * Username of an active, phone-verified account
     */
    username: string;
    /**
     * A predefined project role or a custom role of this project
     */
    roleId: string;
  };
  export type UpdateMemberDto = {
    /**
     * A predefined project role or a custom role of this project
     */
    roleId: string;
  };
  export type CreateBoundaryDto = {
    projectId: string;
    name: string;
    /**
     * GeoJSON MultiPolygon, WGS 84, [longitude, latitude]
     */
    geometry: Partial<{ type: "MultiPolygon" | "Polygon"; coordinates: Array<Array<Array<Array<number>>>> }>;
    /**
     * User-assigned area in square meters. Optional; when null the geodesic area computed from the geometry is reported as areaM2. On update, send null to clear it.
     */
    manualAreaM2?: number | null;
  };
  export type BoundaryResponseDto = {
    id: string;
    projectId: string;
    name: string;
    /**
     * GeoJSON MultiPolygon, WGS 84, [longitude, latitude]
     */
    geometry: Partial<{ type: "MultiPolygon" | "Polygon"; coordinates: Array<Array<Array<Array<number>>>> }>;
    /**
     * Geodesic area in square meters, computed from the geometry
     */
    computedAreaM2: number;
    /**
     * Area assigned by the user; null when none was supplied
     */
    manualAreaM2: number | null;
    /**
     * manualAreaM2 when set, otherwise computedAreaM2
     */
    areaM2: number;
    createdAt: Date;
    updatedAt: Date;
  };
  export type BoundarySnapshotResponseDto = {
    /**
     * Height of the snapshot image in pixels
     */
    height: number;
    /**
     * Width of the snapshot image in pixels
     */
    width: number;
    /**
     * Satellite snapshot image encoded as a base64 string
     */
    image: Blob;
    /**
     * SVG path data for the boundary overlay, in snapshot pixels
     */
    d: string;
  };
  export type BoundaryLocationResponseDto = {
    type: "Point";
    /**
     * Geographic location in WGS 84, [longitude, latitude]
     */
    coordinates: Array<number>;
  };
  export type UpdateBoundaryDto = Partial<{
    name: string;
    /**
     * GeoJSON MultiPolygon, WGS 84, [longitude, latitude]
     */
    geometry: Partial<{ type: "MultiPolygon" | "Polygon"; coordinates: Array<Array<Array<Array<number>>>> }>;
    /**
     * User-assigned area in square meters. Optional; when null the geodesic area computed from the geometry is reported as areaM2. On update, send null to clear it.
     */
    manualAreaM2: number | null;
  }>;
  export type MapFeatureGeometryResponseDto = { type: "Polygon"; coordinates: Array<Array<Array<number>>> };
  export type MapFeaturePropertiesResponseDto = {
    level: "region" | "block" | "parcel";
    name: string;
    /**
     * areaM2 in hectares
     */
    areaHa: number;
    parentId: string | null;
    boundaryId: string;
    status: "active" | "inactive";
    /**
     * The boundary's manualAreaM2 when set, otherwise its computedAreaM2
     */
    areaM2: number;
    /**
     * Geodesic area computed from the geometry
     */
    computedAreaM2: number;
    /**
     * Area assigned by the user; null when none was supplied
     */
    manualAreaM2: number | null;
    description?: string;
  };
  export type MapFeatureResponseDto = {
    type: "Feature";
    id: string;
    geometry: MapFeatureGeometryResponseDto;
    properties: MapFeaturePropertiesResponseDto;
  };
  export type MapFeaturesResponseDto = { type: "FeatureCollection"; features: Array<MapFeatureResponseDto> };
  export type MapPolygon = {
    type: "Polygon";
    /**
     * Rings of [longitude, latitude]. The first ring is the outline, later rings are holes. Rings are closed.
     */
    coordinates: Array<Array<Array<number>>>;
  };
  export type CreateMapFeatureDto = {
    level: "region" | "block" | "parcel";
    name: string;
    /**
     * Ignored for parcels, which have no description
     */
    description?: string;
    status?: "active" | "inactive";
    geometry: MapPolygon;
    /**
     * User-assigned area in square meters. Optional; when null the geodesic area computed from the geometry is reported as areaM2. On update, send null to clear it.
     */
    manualAreaM2?: number | null;
  };
  export type UpdateMapFeatureDto = Partial<{
    name: string;
    /**
     * Ignored for parcels, which have no description
     */
    description: string;
    status: "active" | "inactive";
    geometry: MapPolygon;
    /**
     * User-assigned area in square meters. Optional; when null the geodesic area computed from the geometry is reported as areaM2. On update, send null to clear it.
     */
    manualAreaM2: number | null;
  }>;
  export type RegionStatus = "active" | "inactive";
  export type CreateRegionDto = {
    name: string;
    description?: string;
    status?: RegionStatus;
    /**
     * Existing draft boundary to use instead of geometry
     */
    boundaryId?: string;
    /**
     * GeoJSON MultiPolygon, WGS 84, [longitude, latitude]
     */
    geometry?: Partial<{ type: "MultiPolygon" | "Polygon"; coordinates: Array<Array<Array<Array<number>>>> }>;
    /**
     * User-assigned area in square meters. Optional; when null the geodesic area computed from the geometry is reported as areaM2. On update, send null to clear it.
     */
    manualAreaM2?: number | null;
  };
  export type RegionResponseDto = {
    id: string;
    projectId: string;
    boundaryId: string;
    name: string;
    description: string;
    status: RegionStatus;
    /**
     * Area in square meters: the boundary's manualAreaM2 when set, otherwise its computedAreaM2
     */
    areaM2: number;
    createdAt: Date;
    updatedAt: Date;
    /**
     * Number of blocks in the region. Only present in list responses
     */
    blocksCount?: number;
    /**
     * Number of parcels in the region. Only present in list responses
     */
    parcelsCount?: number;
  };
  export type BlockStatus = "active" | "inactive";
  export type BlockResponseDto = {
    id: string;
    projectId: string;
    /**
     * Derived from the block outline by the database
     */
    regionId: string;
    boundaryId: string;
    name: string;
    description: string;
    status: BlockStatus;
    /**
     * Area in square meters: the boundary's manualAreaM2 when set, otherwise its computedAreaM2
     */
    areaM2: number;
    createdAt: Date;
    updatedAt: Date;
    /**
     * Number of parcels in the block. Only present in list responses
     */
    parcelsCount?: number;
    region?: RegionResponseDto;
    boundary?: BoundaryResponseDto;
  };
  export type ParcelStatus = "active" | "inactive";
  export type OwnerResponseDto = {
    id: string;
    projectId: string;
    userId: string;
    name: string;
    phone?: string | null;
    email?: string | null;
    secondPhoneNumber?: string | null;
    notes?: string | null;
    nationalId: string;
    dateOfBirth?: Date | null;
    fatherName?: string | null;
    status: "active" | "inactive" | "pending";
    type: "representative" | "heir" | "owner";
    parcelsCount: number;
    totalArea: number;
    createdAt: Date;
    updatedAt: Date;
  };
  export type OwnershipWithOwnerResponseDto = {
    parcelId: string;
    ownerId: string;
    sharePct: number;
    createdAt: Date;
    updatedAt: Date;
    owner: OwnerResponseDto;
  };
  export type ParcelResponseDto = {
    id: string;
    projectId: string;
    /**
     * Derived from the parcel outline by the database
     */
    regionId: string;
    /**
     * Derived from the parcel outline by the database; null when no block contains the parcel
     */
    blockId?: string | null;
    boundaryId: string;
    name: string;
    status: ParcelStatus;
    /**
     * Area in square meters: the boundary's manualAreaM2 when set, otherwise its computedAreaM2
     */
    areaM2: number;
    location: BoundaryLocationResponseDto;
    /**
     * % of the region this parcel occupies
     */
    regionOccupancyPct: number;
    /**
     * % of the block this parcel occupies
     */
    blockOccupancyPct?: number | null;
    createdAt: Date;
    updatedAt: Date;
    /**
     * Number of owners holding a share. Only present in list responses
     */
    ownershipsCount?: number;
    /**
     * Only present in list responses
     */
    ownerships?: Array<OwnershipWithOwnerResponseDto>;
    region?: RegionResponseDto;
    /**
     * Only present in list responses; null when the parcel is in no block
     */
    block?: (BlockResponseDto & (Record<string, unknown> | null)) | null;
    boundary?: (BoundaryResponseDto & (Record<string, unknown> | null)) | null;
  };
  export type RegionDetailResponseDto = {
    id: string;
    projectId: string;
    boundaryId: string;
    name: string;
    description: string;
    status: RegionStatus;
    /**
     * Area in square meters: the boundary's manualAreaM2 when set, otherwise its computedAreaM2
     */
    areaM2: number;
    createdAt: Date;
    updatedAt: Date;
    /**
     * Number of blocks in the region. Only present in list responses
     */
    blocksCount?: number;
    /**
     * Number of parcels in the region. Only present in list responses
     */
    parcelsCount?: number;
    project: ProjectResponseDto;
    boundary: BoundaryResponseDto;
    blocks: Array<BlockResponseDto>;
    parcels: Array<ParcelResponseDto>;
  };
  export type UpdateRegionDto = Partial<{
    name: string;
    description: string;
    status: RegionStatus;
    /**
     * GeoJSON MultiPolygon, WGS 84, [longitude, latitude]
     */
    geometry: Partial<{ type: "MultiPolygon" | "Polygon"; coordinates: Array<Array<Array<Array<number>>>> }>;
    /**
     * User-assigned area in square meters. Optional; when null the geodesic area computed from the geometry is reported as areaM2. On update, send null to clear it.
     */
    manualAreaM2: number | null;
  }>;
  export type CreateBlockDto = {
    name: string;
    description?: string;
    status?: BlockStatus;
    /**
     * Existing draft boundary to use instead of geometry
     */
    boundaryId?: string;
    /**
     * GeoJSON MultiPolygon, WGS 84, [longitude, latitude]
     */
    geometry?: Partial<{ type: "MultiPolygon" | "Polygon"; coordinates: Array<Array<Array<Array<number>>>> }>;
    /**
     * User-assigned area in square meters. Optional; when null the geodesic area computed from the geometry is reported as areaM2. On update, send null to clear it.
     */
    manualAreaM2?: number | null;
  };
  export type BlockDetailResponseDto = {
    id: string;
    projectId: string;
    /**
     * Derived from the block outline by the database
     */
    regionId: string;
    boundaryId: string;
    name: string;
    description: string;
    status: BlockStatus;
    /**
     * Area in square meters: the boundary's manualAreaM2 when set, otherwise its computedAreaM2
     */
    areaM2: number;
    createdAt: Date;
    updatedAt: Date;
    /**
     * Number of parcels in the block. Only present in list responses
     */
    parcelsCount?: number;
    boundary: BoundaryResponseDto;
    project: ProjectResponseDto;
    region: RegionResponseDto;
    parcels: Array<ParcelResponseDto>;
  };
  export type UpdateBlockDto = Partial<{
    name: string;
    description: string;
    status: BlockStatus;
    /**
     * GeoJSON MultiPolygon, WGS 84, [longitude, latitude]
     */
    geometry: Partial<{ type: "MultiPolygon" | "Polygon"; coordinates: Array<Array<Array<Array<number>>>> }>;
    /**
     * User-assigned area in square meters. Optional; when null the geodesic area computed from the geometry is reported as areaM2. On update, send null to clear it.
     */
    manualAreaM2: number | null;
  }>;
  export type CreateParcelDto = {
    name: string;
    status?: ParcelStatus;
    /**
     * Existing draft boundary to use instead of geometry
     */
    boundaryId?: string;
    /**
     * GeoJSON MultiPolygon, WGS 84, [longitude, latitude]
     */
    geometry?: Partial<{ type: "MultiPolygon" | "Polygon"; coordinates: Array<Array<Array<Array<number>>>> }>;
    /**
     * User-assigned area in square meters. Optional; when null the geodesic area computed from the geometry is reported as areaM2. On update, send null to clear it.
     */
    manualAreaM2?: number | null;
  };
  export type ParcelDetailResponseDto = {
    id: string;
    projectId: string;
    /**
     * Derived from the parcel outline by the database
     */
    regionId: string;
    /**
     * Derived from the parcel outline by the database; null when no block contains the parcel
     */
    blockId?: string | null;
    boundaryId: string;
    name: string;
    status: ParcelStatus;
    /**
     * Area in square meters: the boundary's manualAreaM2 when set, otherwise its computedAreaM2
     */
    areaM2: number;
    location: BoundaryLocationResponseDto;
    /**
     * % of the region this parcel occupies
     */
    regionOccupancyPct: number;
    /**
     * % of the block this parcel occupies
     */
    blockOccupancyPct?: number | null;
    createdAt: Date;
    updatedAt: Date;
    /**
     * Number of owners holding a share
     */
    ownershipsCount: number;
    boundary: (BoundaryResponseDto & (Record<string, unknown> | null)) | null;
    project: ProjectResponseDto;
    region: RegionResponseDto;
    block: (BlockResponseDto & (Record<string, unknown> | null)) | null;
    ownerships: Array<OwnershipWithOwnerResponseDto>;
  };
  export type UpdateParcelDto = Partial<{
    name: string;
    status: ParcelStatus;
    /**
     * GeoJSON MultiPolygon, WGS 84, [longitude, latitude]
     */
    geometry: Partial<{ type: "MultiPolygon" | "Polygon"; coordinates: Array<Array<Array<Array<number>>>> }>;
    /**
     * User-assigned area in square meters. Optional; when null the geodesic area computed from the geometry is reported as areaM2. On update, send null to clear it.
     */
    manualAreaM2: number | null;
  }>;
  export type AssignOwnerDto = {
    /**
     * Must belong to the same project as the parcel
     */
    ownerId: string;
    /**
     * Percent of the parcel; all shares of a parcel sum to ≤ 100
     */
    sharePct: number;
  };
  export type OwnershipResponseDto = {
    parcelId: string;
    ownerId: string;
    sharePct: number;
    createdAt: Date;
    updatedAt: Date;
  };
  export type UpdateOwnershipDto = {
    /**
     * Percent of the parcel; all shares of a parcel sum to ≤ 100
     */
    sharePct: number;
  };
  export type CreateOwnerDto = {
    name: string;
    phone?: string | null;
    email?: string | null;
    /**
     * A second Iranian mobile number of the owner. Entered by staff, so it counts as verified
     */
    secondPhoneNumber?: string | null;
    notes?: string | null;
    /**
     * Ten digits. It is also the username of the owner's account and its initial password
     */
    nationalId: string;
    dateOfBirth?: Date | null;
    fatherName?: string | null;
    status: "active" | "inactive" | "pending";
    type: "representative" | "heir" | "owner";
  };
  export type UpdateOwnerDto = Partial<{
    name: string;
    phone: string | null;
    email: string | null;
    /**
     * A second Iranian mobile number of the owner. Entered by staff, so it counts as verified
     */
    secondPhoneNumber: string | null;
    notes: string | null;
    /**
     * Ten digits. It is also the username of the owner's account and its initial password
     */
    nationalId: string;
    dateOfBirth: Date | null;
    fatherName: string | null;
    status: "active" | "inactive" | "pending";
    type: "representative" | "heir" | "owner";
  }>;
  export type OwnershipWithParcelResponseDto = {
    parcelId: string;
    ownerId: string;
    sharePct: number;
    createdAt: Date;
    updatedAt: Date;
    parcel: ParcelResponseDto;
  };
  export type UserResponseDto = {
    id: string;
    username: string;
    phone: string | null;
    /**
     * Null until registration is finished
     */
    phoneVerifiedAt: Date | null;
    /**
     * Verified second phone number; null when there is none
     */
    secondaryPhone: string | null;
    email: string | null;
    isActive: boolean;
    systemRoleId: string | null;
    createdAt: Date;
    updatedAt: Date;
  };
  export type UpdateUserDto = Partial<{
    /**
     * Deactivating an account also ends its session
     */
    isActive: boolean;
    /**
     * A system role, or null to remove it
     */
    systemRoleId: string | null;
  }>;
  export type UpdateUserProfileDto = Partial<{
    /**
     * Lower case letters, digits and "_"; not only digits. Case-insensitive.
     */
    username: string;
    /**
     * null removes the email
     */
    email: string | null;
    /**
     * Required to change your own password or to remove your own second phone number. Ignored when an administrator changes another account.
     */
    currentPassword: string;
    /**
     * Ends every session of the account
     */
    newPassword: string;
    /**
     * Iranian mobile number in any common format. It is not applied yet: a code is sent to it, then `POST /users/:id/phone/confirm` applies it.
     */
    phone: string;
    /**
     * A second Iranian mobile number, verified the same way as `phone` (a code is sent to it; finish with `POST /users/:id/secondary-phone/confirm`). null removes it at once; the owner must then send `currentPassword`. It can never be a number that is already anyone's primary or second number.
     */
    secondaryPhone: string | null;
  }>;
  export type UpdateUserProfileResponseDto = {
    user: UserResponseDto;
    /**
     * Present when a new primary phone number was requested: the code that was sent to it
     */
    phoneChallenge: (OtpDispatchResponseDto & (Record<string, unknown> | null)) | null;
    /**
     * Present when a new second phone number was requested: the code that was sent to it
     */
    secondaryPhoneChallenge: (OtpDispatchResponseDto & (Record<string, unknown> | null)) | null;
  };
  export type ConfirmPhoneChangeDto = {
    /**
     * Iranian mobile number in any common format; stored and returned as E.164 (`+989123456789`)
     */
    phone: string;
    code: string;
  };
  export type PermissionDefinitionResponseDto = {
    resource: Resource;
    action: Action;
    target: Target;
    description: string;
    /**
     * False when only a system role may hold the permission
     */
    projectAssignable: boolean;
  };
  export type RoleResponseDto = {
    id: string;
    name: string;
    /**
     * Localized display label for predefined roles; null for custom roles
     */
    displayName: string | null;
    description: string;
    scope: RoleScope;
    /**
     * Predefined (seeded) roles cannot be changed or deleted
     */
    isSystem: boolean;
    /**
     * The project a custom role belongs to; null for predefined roles
     */
    projectId: string | null;
    permissions: Array<PermissionDto>;
    createdAt: Date;
    updatedAt: Date;
  };
  export type CreateRoleDto = {
    name: string;
    description?: string;
    /**
     * Only permissions a project role may hold, and only ones you hold yourself
     */
    permissions: Array<PermissionDto>;
  };
  export type UpdateRoleDto = Partial<{
    name: string;
    description: string;
    /**
     * Replaces the whole permission set
     */
    permissions: Array<PermissionDto>;
  }>;
  export type DocumentStatus = "pending" | "review" | "rejected" | "approved";
  export type DocumentResponseDto = {
    id: string;
    projectId: string;
    parcelId: string;
    ownerId: string;
    title: string;
    description: string | null;
    status: DocumentStatus;
    /**
     * The name the file had when it was uploaded
     */
    fileName: string;
    mimeType: string;
    /**
     * Size in bytes
     */
    sizeBytes: number;
    /**
     * Set when, and only when, the status is `rejected`
     */
    rejectionReason: string | null;
    /**
     * Who made the last decision
     */
    reviewedById: string | null;
    reviewedAt: Date | null;
    createdById: string | null;
    createdAt: Date;
    updatedAt: Date;
  };
  export type UpdateDocumentDto = Partial<{
    title: string;
    /**
     * null clears the description
     */
    description: Record<string, unknown> | null;
  }>;
  export type RejectDocumentDto = {
    /**
     * Why the document is rejected; the owner sees it
     */
    reason: string;
  };
  /**
   * What the API takes and gives
   */
  export type TicketSubject = "TECHNICAL_SUPPORT" | "PARCEL_ISSUE" | "DOCUMENT_ISSUE" | "OTHER";
  export type TicketSubjectResponseDto = {
    value: TicketSubject;
    /**
     * What to show
     */
    label: string;
  };
  export type CreateTicketDto = {
    projectId: string;
    /**
     * A parcel of the project in which the caller holds a share
     */
    parcelId: string;
    subject: TicketSubject;
    /**
     * title of ticket
     */
    title: string;
    /**
     * What the owner asks: the first message of the ticket
     */
    content: string;
    /**
     * Ids of documents to attach. Each must be for the ticket's parcel and owner, uploaded by you, and not deleted. Upload them first with `POST /parcels/:parcelId/documents`.
     */
    documentIds?: Array<string>;
  };
  export type TicketStatus = "OPEN" | "IN_PROGRESS" | "WAITING_FOR_OWNER" | "RESOLVED" | "CLOSED";
  export type TicketAttachmentResponseDto = {
    documentId: string;
    title: string;
    /**
     * The name the file had when it was uploaded
     */
    fileName: string;
    mimeType: string;
    /**
     * Size in bytes
     */
    sizeBytes: number;
    status: DocumentStatus;
  };
  export type TicketMessageResponseDto = {
    id: string;
    ticketId: string;
    /**
     * The user account that wrote it
     */
    senderId: string;
    /**
     * Whether the owner of the ticket wrote it (otherwise a staff member did)
     */
    fromOwner: boolean;
    content: string;
    /**
     * Documents deleted since are not listed
     */
    attachments: Array<TicketAttachmentResponseDto>;
    createdAt: Date;
  };
  export type CreateTicketResponseDto = {
    id: string;
    projectId: string;
    projectName: string | null;
    parcelId: string;
    parcelName: string | null;
    /**
     * The owner record the ticket is for
     */
    ownerId: string;
    ownerName: string | null;
    trackingCode: string;
    subject: TicketSubject;
    title: string;
    status: TicketStatus;
    /**
     * Set when, and only when, the status is `CLOSED`
     */
    closedAt: Date | null;
    /**
     * How many messages the conversation has
     */
    messageCount: number;
    createdAt: Date;
    /**
     * The last activity: a message or a change of status
     */
    updatedAt: Date;
    firstMessage: TicketMessageResponseDto;
  };
  export type TicketResponseDto = {
    id: string;
    projectId: string;
    projectName: string | null;
    parcelId: string;
    parcelName: string | null;
    /**
     * The owner record the ticket is for
     */
    ownerId: string;
    ownerName: string | null;
    trackingCode: string;
    subject: TicketSubject;
    title: string;
    status: TicketStatus;
    /**
     * Set when, and only when, the status is `CLOSED`
     */
    closedAt: Date | null;
    /**
     * How many messages the conversation has
     */
    messageCount: number;
    createdAt: Date;
    /**
     * The last activity: a message or a change of status
     */
    updatedAt: Date;
  };
  export type SendTicketMessageDto = {
    /**
     * The message
     */
    content: string;
    /**
     * Ids of documents to attach. Each must be for the ticket's parcel and owner, uploaded by you, and not deleted. Upload them first with `POST /parcels/:parcelId/documents`.
     */
    documentIds?: Array<string>;
  };
  export type ChangeTicketStatusDto = { status: TicketStatus };

  // </Schemas>
}

export namespace Endpoints {
  // <Endpoints>

  /**
   * Requires `member:invite` in the active project. Sends a verification code to the phone number. The answer is the same whether or not the username or phone is already registered.
   */
  export type post_AuthController_register = {
    method: "POST";
    path: "/auth/register";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      body: Schemas.RegisterUserDto;
    };
    responses: {
      202: Schemas.OtpDispatchResponseDto;
      400: Schemas.ValidationErrorResponseDto | Schemas.ErrorResponseDto;
      401: Schemas.ErrorResponseDto;
      403: Schemas.ErrorResponseDto;
      429: Schemas.ErrorResponseDto;
    };
  };
  /**
   * Activates the account; sign in afterwards.
   */
  export type post_AuthController_verifyRegistration = {
    method: "POST";
    path: "/auth/register/verify";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      body: Schemas.VerifyRegistrationDto;
    };
    responses: {
      204: unknown;
      400: Schemas.ValidationErrorResponseDto | Schemas.ErrorResponseDto;
      429: Schemas.ErrorResponseDto;
    };
  };
  /**
   * Sets the session cookie and ends any previous session of this account. An owner account (username = national id, initial password = national id) answers `PHONE_NOT_VERIFIED` until its phone is verified through the code sign-in (`POST /auth/login/otp/request` and `/verify`), and afterwards refuses the password altogether.
   */
  export type post_AuthController_login = {
    method: "POST";
    path: "/auth/login";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      body: Schemas.LoginDto;
    };
    responses: {
      200: Schemas.SessionResponseDto;
      400: Schemas.ValidationErrorResponseDto | Schemas.ErrorResponseDto;
      401: Schemas.ErrorResponseDto;
      403: Schemas.ErrorResponseDto;
    };
    responseHeaders: { 200: { "Set-Cookie": string } };
  };
  export type post_AuthController_logout = {
    method: "POST";
    path: "/auth/logout";
    requestFormat: "json";
    responseFormat: "json";
    parameters: never;
    responses: { 204: unknown; 401: Schemas.ErrorResponseDto; 403: Schemas.ErrorResponseDto };
  };
  /**
   * Issues a new session identifier and restarts the idle timer. The absolute deadline does not move.
   */
  export type post_AuthController_renew = {
    method: "POST";
    path: "/auth/session/renew";
    requestFormat: "json";
    responseFormat: "json";
    parameters: never;
    responses: { 200: Schemas.SessionResponseDto; 401: Schemas.ErrorResponseDto; 403: Schemas.ErrorResponseDto };
    responseHeaders: { 200: { "Set-Cookie": string } };
  };
  export type get_AuthController_me = {
    method: "GET";
    path: "/auth/me";
    requestFormat: "json";
    responseFormat: "json";
    parameters: never;
    responses: { 200: Schemas.CurrentUserResponseDto; 401: Schemas.ErrorResponseDto; 403: Schemas.ErrorResponseDto };
  };
  /**
   * Sends a code to the phone number that was named (primary or second), or to the primary phone of the named account. The answer is the same whether or not the account exists.
   */
  export type post_AuthController_forgotPassword = {
    method: "POST";
    path: "/auth/password/forgot";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      body: Schemas.ForgotPasswordDto;
    };
    responses: {
      202: Schemas.OtpDispatchResponseDto;
      400: Schemas.ValidationErrorResponseDto | Schemas.ErrorResponseDto;
      429: Schemas.ErrorResponseDto;
    };
  };
  /**
   * Ends the account's session. Sign in with the new password afterwards.
   */
  export type post_AuthController_resetPassword = {
    method: "POST";
    path: "/auth/password/reset";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      body: Schemas.ResetPasswordDto;
    };
    responses: {
      204: unknown;
      400: Schemas.ValidationErrorResponseDto | Schemas.ErrorResponseDto;
      429: Schemas.ErrorResponseDto;
    };
  };
  /**
   * Sends a code to the primary phone of the account with this username. The answer is the same whether or not the account exists or may sign in.
   */
  export type post_OtpLoginController_request = {
    method: "POST";
    path: "/auth/login/otp/request";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      body: Schemas.OtpLoginRequestDto;
    };
    responses: {
      202: Schemas.OtpDispatchResponseDto;
      400: Schemas.ValidationErrorResponseDto | Schemas.ErrorResponseDto;
      429: Schemas.ErrorResponseDto;
    };
  };
  /**
   * Sets the session cookie and ends any previous session of this account. Wrong codes count against the account and lock it for a while after too many (`OTP_LOGIN_MAX_FAILED_ATTEMPTS`, `OTP_LOGIN_LOCKOUT_SECONDS`). For an owner account whose phone is not verified yet, a correct code verifies it.
   */
  export type post_OtpLoginController_verify = {
    method: "POST";
    path: "/auth/login/otp/verify";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      body: Schemas.OtpLoginVerifyDto;
    };
    responses: {
      200: Schemas.SessionResponseDto;
      400: Schemas.ValidationErrorResponseDto | Schemas.ErrorResponseDto;
      429: Schemas.ErrorResponseDto;
    };
    responseHeaders: { 200: { "Set-Cookie": string } };
  };
  /**
   * Returns password and one-time-code availability. This endpoint reveals whether a username is registered and which sign-in methods it may use.
   */
  export type post_LoginMethodsController_determine = {
    method: "POST";
    path: "/auth/login/methods";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      body: Schemas.LoginMethodsRequestDto;
    };
    responses: {
      200: Schemas.LoginMethodsResponseDto;
      400: Schemas.ValidationErrorResponseDto | Schemas.ErrorResponseDto;
    };
  };
  /**
   * Records and parcels are created in the active project. It is empty after every login, and cleared if the project is deleted.
   */
  export type put_ActiveProjectController_setActiveProject = {
    method: "PUT";
    path: "/auth/session/project";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      body: Schemas.SetActiveProjectDto;
    };
    responses: {
      200: Schemas.ActiveProjectResponseDto;
      400: Schemas.ValidationErrorResponseDto | Schemas.ErrorResponseDto;
      401: Schemas.ErrorResponseDto;
      403: Schemas.ErrorResponseDto;
      404: Schemas.ErrorResponseDto;
    };
  };
  /**
   * Newest first. Which entries you see follows your `audit:read` permission: `any` (system roles) all of them, `others` those of other users in your projects, `own` the changes you made. Entries of records that belong to no project (accounts) are visible to system roles only.
   */
  export type get_AuditController_list = {
    method: "GET";
    path: "/audit-logs";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      query?: Partial<{
        page: number;
        limit: number;
        projectId: string;
        tableName: string;
        recordId: string;
        actorId: string;
        action: Schemas.AuditAction;
        from: Date;
        to: Date;
      }>;
    };
    responses: { 200: { items: Array<Schemas.AuditLogResponseDto>; total: number; page: number; limit: number } };
  };
  export type post_ProjectController_create = {
    method: "POST";
    path: "/projects";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      body: Schemas.CreateProjectDto;
    };
    responses: { 201: Schemas.ProjectResponseDto };
  };
  export type get_ProjectController_list = {
    method: "GET";
    path: "/projects";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      query?: Partial<{ page: number; limit: number; search: string }>;
    };
    responses: { 200: { items: Array<Schemas.ProjectResponseDto>; total: number; page: number; limit: number } };
  };
  export type get_ProjectController_get = {
    method: "GET";
    path: "/projects/{id}";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      path: { id: string };
    };
    responses: { 200: Schemas.ProjectResponseDto };
  };
  export type patch_ProjectController_update = {
    method: "PATCH";
    path: "/projects/{id}";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      path: { id: string };

      body: Schemas.UpdateProjectDto;
    };
    responses: { 200: Schemas.ProjectResponseDto };
  };
  export type delete_ProjectController_remove = {
    method: "DELETE";
    path: "/projects/{id}";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      path: { id: string };
    };
    responses: { 204: unknown };
  };
  /**
   * Contact details are included only for yourself and for system-level callers.
   */
  export type get_UserRoleAssignmentsController_list = {
    method: "GET";
    path: "/project/members";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      query?: Partial<{ projectId: string }>;
    };
    responses: {
      200: Array<Schemas.MemberResponseDto>;
      400: Schemas.ValidationErrorResponseDto | Schemas.ErrorResponseDto;
      401: Schemas.ErrorResponseDto;
      403: Schemas.ErrorResponseDto;
      404: Schemas.ErrorResponseDto;
      409: Schemas.ErrorResponseDto;
    };
  };
  /**
   * You can assign only roles whose permissions you hold in this project yourself.
   */
  export type post_UserRoleAssignmentsController_add = {
    method: "POST";
    path: "/project/members";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      query?: Partial<{ projectId: string }>;

      body: Schemas.AddMemberDto;
    };
    responses: {
      201: Schemas.MemberResponseDto;
      400: Schemas.ValidationErrorResponseDto | Schemas.ErrorResponseDto;
      401: Schemas.ErrorResponseDto;
      403: Schemas.ErrorResponseDto;
      404: Schemas.ErrorResponseDto;
      409: Schemas.ErrorResponseDto;
    };
  };
  /**
   * Returns usernames of active, phone-verified accounts that are not already project members. Requires `member:invite` in the project.
   */
  export type get_UserRoleAssignmentsController_listAvailable = {
    method: "GET";
    path: "/project/members/available";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      query?: Partial<{ projectId: string }>;
    };
    responses: {
      200: Array<Schemas.ProjectInviteCandidateDto>;
      400: Schemas.ValidationErrorResponseDto | Schemas.ErrorResponseDto;
      401: Schemas.ErrorResponseDto;
      403: Schemas.ErrorResponseDto;
      404: Schemas.ErrorResponseDto;
      409: Schemas.ErrorResponseDto;
    };
  };
  /**
   * You can neither assign a role stronger than your own nor change a member who holds one. The last project owner cannot be demoted, and the predefined `owner` role cannot be assigned by hand: it follows the owner records.
   */
  export type patch_UserRoleAssignmentsController_changeRole = {
    method: "PATCH";
    path: "/project/members/{userId}";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      query?: Partial<{ projectId: string }>;
      path: { userId: string };

      body: Schemas.UpdateMemberDto;
    };
    responses: {
      200: Schemas.MemberResponseDto;
      400: Schemas.ValidationErrorResponseDto | Schemas.ErrorResponseDto;
      401: Schemas.ErrorResponseDto;
      403: Schemas.ErrorResponseDto;
      404: Schemas.ErrorResponseDto;
      409: Schemas.ErrorResponseDto;
    };
  };
  export type delete_UserRoleAssignmentsController_remove = {
    method: "DELETE";
    path: "/project/members/{userId}";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      query?: Partial<{ projectId: string }>;
      path: { userId: string };
    };
    responses: {
      204: unknown;
      400: Schemas.ValidationErrorResponseDto | Schemas.ErrorResponseDto;
      401: Schemas.ErrorResponseDto;
      403: Schemas.ErrorResponseDto;
      404: Schemas.ErrorResponseDto;
      409: Schemas.ErrorResponseDto;
    };
  };
  /**
   * Creates a draft boundary; it becomes a region, block or parcel outline when one is created with its boundaryId
   */
  export type post_BoundaryController_create = {
    method: "POST";
    path: "/boundaries";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      body: Schemas.CreateBoundaryDto;
    };
    responses: { 201: Schemas.BoundaryResponseDto };
  };
  /**
   * Returns a paginated list of boundaries. Results can be filtered by project and name.
   */
  export type get_BoundaryController_list = {
    method: "GET";
    path: "/boundaries";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      query?: Partial<{ page: number; limit: number; projectId: string; search: string }>;
    };
    responses: { 200: { items: Array<Schemas.BoundaryResponseDto>; total: number; page: number; limit: number } };
  };
  /**
   * Returns the merged satellite image and SVG path data for the boundary at the requested zoom level.
   */
  export type get_BoundaryController_getBoundaryTiles = {
    method: "GET";
    path: "/boundaries/{id}/tiles/snapshot";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      query?: Partial<{ zoom: number }>;
      path: { id: string };
    };
    responses: { 200: Schemas.BoundarySnapshotResponseDto };
  };
  /**
   * Returns the boundary identified by the supplied UUID.
   */
  export type get_BoundaryController_get = {
    method: "GET";
    path: "/boundaries/{id}";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      path: { id: string };
    };
    responses: { 200: Schemas.BoundaryResponseDto };
  };
  /**
   * Partially updates a boundary. The project association cannot be changed.
   */
  export type patch_BoundaryController_update = {
    method: "PATCH";
    path: "/boundaries/{id}";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      path: { id: string };

      body: Schemas.UpdateBoundaryDto;
    };
    responses: { 200: Schemas.BoundaryResponseDto };
  };
  /**
   * Permanently deletes the boundary identified by the supplied UUID.
   */
  export type delete_BoundaryController_remove = {
    method: "DELETE";
    path: "/boundaries/{id}";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      path: { id: string };
    };
    responses: { 204: unknown };
  };
  /**
   * Returns a GeoJSON Point derived from the boundary vertex coordinates.
   */
  export type get_BoundaryController_getLocation = {
    method: "GET";
    path: "/boundaries/{id}/location";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      path: { id: string };
    };
    responses: { 200: Schemas.BoundaryLocationResponseDto };
  };
  /**
   * Returns a cached 256x256 PNG or JPEG tile. On a cache miss, request headers are forwarded to Esri except credentials and hop-by-hop headers.
   */
  export type get_TilesController_getTile = {
    method: "GET";
    path: "/tiles/{z}/{x}/{y}";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      path: { y: number; x: number; z: number };
    };
    responses: { 200: unknown; 404: unknown };
  };
  /**
   * Returns a cached 256x256 PNG whose pixels encode elevation in metres as (R * 256 + G + B / 256) - 32768. Standard XYZ addressing (x = column, y = row). Zoom is limited to ELEVATION_TILE_MAX_ZOOM (default 15).
   */
  export type get_TilesController_getElevationTile = {
    method: "GET";
    path: "/tiles/elevation/{z}/{x}/{y}";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      path: { y: number; x: number; z: number };
    };
    responses: { 200: unknown; 404: unknown };
  };
  export type get_MapController_getFeatures = {
    method: "GET";
    path: "/map/features";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      query: { projectId: string };
    };
    responses: { 200: Schemas.MapFeaturesResponseDto };
  };
  /**
   * Created in the active project (`PUT /auth/session/project`). Returns the feature as the list does, including what the database derived: area and parent.
   */
  export type post_MapController_create = {
    method: "POST";
    path: "/map/features";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      body: Schemas.CreateMapFeatureDto;
    };
    responses: { 201: Schemas.MapFeatureResponseDto; 409: Schemas.ErrorResponseDto; 422: Schemas.ErrorResponseDto };
  };
  /**
   * Only the fields that are sent change. The level is found from the id. The response carries the derived values after the change: area and parent. Other features may change too (a parent's area, children).
   */
  export type patch_MapController_update = {
    method: "PATCH";
    path: "/map/features/{id}";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      path: { id: string };

      body: Schemas.UpdateMapFeatureDto;
    };
    responses: {
      200: Schemas.MapFeatureResponseDto;
      404: Schemas.ErrorResponseDto;
      409: Schemas.ErrorResponseDto;
      422: Schemas.ErrorResponseDto;
    };
  };
  /**
   * Refused while a region or block still contains features.
   */
  export type delete_MapController_remove = {
    method: "DELETE";
    path: "/map/features/{id}";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      path: { id: string };
    };
    responses: { 204: unknown; 404: Schemas.ErrorResponseDto; 409: Schemas.ErrorResponseDto };
  };
  /**
   * Send geometry, or the boundaryId of a finished draft
   */
  export type post_RegionController_create = {
    method: "POST";
    path: "/regions";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      body: Schemas.CreateRegionDto;
    };
    responses: { 201: Schemas.RegionResponseDto; 409: Schemas.ErrorResponseDto };
  };
  /**
   * Each region carries the number of blocks and parcels it contains
   */
  export type get_RegionController_list = {
    method: "GET";
    path: "/regions";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      query?: Partial<{ page: number; limit: number; projectId: string; status: Schemas.RegionStatus; search: string }>;
    };
    responses: { 200: { items: Array<Schemas.RegionResponseDto>; total: number; page: number; limit: number } };
  };
  export type get_RegionController_get = {
    method: "GET";
    path: "/regions/{id}";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      path: { id: string };
    };
    responses: { 200: Schemas.RegionResponseDto };
  };
  export type patch_RegionController_update = {
    method: "PATCH";
    path: "/regions/{id}";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      path: { id: string };

      body: Schemas.UpdateRegionDto;
    };
    responses: { 200: Schemas.RegionResponseDto };
  };
  export type delete_RegionController_remove = {
    method: "DELETE";
    path: "/regions/{id}";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      path: { id: string };
    };
    responses: { 204: unknown };
  };
  export type get_RegionController_getDetail = {
    method: "GET";
    path: "/regions/{id}/detail";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      path: { id: string };
    };
    responses: { 200: Schemas.RegionDetailResponseDto };
  };
  export type get_RegionController_listParcels = {
    method: "GET";
    path: "/regions/{id}/parcels";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      path: { id: string };
    };
    responses: { 200: Array<Schemas.ParcelResponseDto> };
  };
  export type get_RegionController_listBlocks = {
    method: "GET";
    path: "/regions/{id}/blocks";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      path: { id: string };
    };
    responses: { 200: Array<Schemas.BlockResponseDto> };
  };
  /**
   * Send geometry, or the boundaryId of a finished draft. The region is not sent: it is the region of the project that contains the block outline.
   */
  export type post_BlockController_create = {
    method: "POST";
    path: "/blocks";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      body: Schemas.CreateBlockDto;
    };
    responses: { 201: Schemas.BlockResponseDto; 409: Schemas.ErrorResponseDto };
  };
  /**
   * Each block carries its region and the number of parcels it contains
   */
  export type get_BlockController_list = {
    method: "GET";
    path: "/blocks";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      query?: Partial<{
        page: number;
        limit: number;
        projectId: string;
        regionId: string;
        status: Schemas.BlockStatus;
        search: string;
      }>;
    };
    responses: { 200: { items: Array<Schemas.BlockResponseDto>; total: number; page: number; limit: number } };
  };
  export type get_BlockController_get = {
    method: "GET";
    path: "/blocks/{id}";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      path: { id: string };
    };
    responses: { 200: Schemas.BlockResponseDto };
  };
  export type patch_BlockController_update = {
    method: "PATCH";
    path: "/blocks/{id}";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      path: { id: string };

      body: Schemas.UpdateBlockDto;
    };
    responses: { 200: Schemas.BlockResponseDto };
  };
  export type delete_BlockController_remove = {
    method: "DELETE";
    path: "/blocks/{id}";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      path: { id: string };
    };
    responses: { 204: unknown };
  };
  export type get_BlockController_getDetail = {
    method: "GET";
    path: "/blocks/{id}/detail";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      path: { id: string };
    };
    responses: { 200: Schemas.BlockDetailResponseDto };
  };
  export type get_BlockController_listParcels = {
    method: "GET";
    path: "/blocks/{id}/parcels";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      path: { id: string };
    };
    responses: { 200: Array<Schemas.ParcelResponseDto> };
  };
  /**
   * Send geometry, or the boundaryId of a finished draft. Region and block are not sent: they are the region and block that contain the parcel outline.
   */
  export type post_ParcelController_create = {
    method: "POST";
    path: "/parcels";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      body: Schemas.CreateParcelDto;
    };
    responses: { 201: Schemas.ParcelResponseDto; 409: Schemas.ErrorResponseDto };
  };
  /**
   * Each parcel carries its region, its block (or null) and the number of owners holding a share
   */
  export type get_ParcelController_list = {
    method: "GET";
    path: "/parcels";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      query?: Partial<{
        page: number;
        limit: number;
        projectId: string;
        regionId: string;
        blockId: string;
        status: Schemas.ParcelStatus;
        search: string;
      }>;
    };
    responses: { 200: { items: Array<Schemas.ParcelResponseDto>; total: number; page: number; limit: number } };
  };
  export type get_ParcelController_get = {
    method: "GET";
    path: "/parcels/{id}";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      path: { id: string };
    };
    responses: { 200: Schemas.ParcelResponseDto };
  };
  export type patch_ParcelController_update = {
    method: "PATCH";
    path: "/parcels/{id}";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      path: { id: string };

      body: Schemas.UpdateParcelDto;
    };
    responses: { 200: Schemas.ParcelResponseDto };
  };
  export type delete_ParcelController_remove = {
    method: "DELETE";
    path: "/parcels/{id}";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      path: { id: string };
    };
    responses: { 204: unknown };
  };
  export type get_ParcelController_getDetail = {
    method: "GET";
    path: "/parcels/{id}/detail";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      path: { id: string };
    };
    responses: { 200: Schemas.ParcelDetailResponseDto };
  };
  export type get_ParcelController_listOwners = {
    method: "GET";
    path: "/parcels/{id}/owners";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      path: { id: string };
    };
    responses: { 200: Array<Schemas.OwnershipWithOwnerResponseDto> };
  };
  export type post_ParcelController_assignOwner = {
    method: "POST";
    path: "/parcels/{id}/owners";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      path: { id: string };

      body: Schemas.AssignOwnerDto;
    };
    responses: { 201: Schemas.OwnershipResponseDto };
  };
  export type patch_ParcelController_updateOwnership = {
    method: "PATCH";
    path: "/parcels/{id}/owners/{ownerId}";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      path: { id: string; ownerId: string };

      body: Schemas.UpdateOwnershipDto;
    };
    responses: { 200: Schemas.OwnershipResponseDto };
  };
  export type delete_ParcelController_removeOwner = {
    method: "DELETE";
    path: "/parcels/{id}/owners/{ownerId}";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      path: { id: string; ownerId: string };
    };
    responses: { 204: unknown };
  };
  export type post_OwnerController_create = {
    method: "POST";
    path: "/owners";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      body: Schemas.CreateOwnerDto;
    };
    responses: { 201: Schemas.OwnerResponseDto; 409: Schemas.ErrorResponseDto };
  };
  export type get_OwnerController_list = {
    method: "GET";
    path: "/owners";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      query?: Partial<{ page: number; limit: number; projectId: string; search: string }>;
    };
    responses: { 200: { items: Array<Schemas.OwnerResponseDto>; total: number; page: number; limit: number } };
  };
  export type get_OwnerController_get = {
    method: "GET";
    path: "/owners/{id}";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      path: { id: string };
    };
    responses: { 200: Schemas.OwnerResponseDto };
  };
  export type patch_OwnerController_update = {
    method: "PATCH";
    path: "/owners/{id}";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      path: { id: string };

      body: Schemas.UpdateOwnerDto;
    };
    responses: { 200: Schemas.OwnerResponseDto };
  };
  export type delete_OwnerController_remove = {
    method: "DELETE";
    path: "/owners/{id}";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      path: { id: string };
    };
    responses: { 204: unknown };
  };
  export type get_OwnerController_listParcels = {
    method: "GET";
    path: "/owners/{id}/parcels";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      path: { id: string };
    };
    responses: { 200: Array<Schemas.OwnershipWithParcelResponseDto> };
  };
  export type get_UsersController_list = {
    method: "GET";
    path: "/users";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      query?: Partial<{ page: number; limit: number; search: string }>;
    };
    responses: {
      200: { items: Array<Schemas.UserResponseDto>; total: number; page: number; limit: number };
      400: Schemas.ValidationErrorResponseDto | Schemas.ErrorResponseDto;
      401: Schemas.ErrorResponseDto;
      403: Schemas.ErrorResponseDto;
    };
  };
  /**
   * Your own account, or any account with the system-level `user:read` permission.
   */
  export type get_UsersController_get = {
    method: "GET";
    path: "/users/{id}";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      path: { id: string };
    };
    responses: {
      200: Schemas.UserResponseDto;
      400: Schemas.ValidationErrorResponseDto | Schemas.ErrorResponseDto;
      401: Schemas.ErrorResponseDto;
      403: Schemas.ErrorResponseDto;
      404: Schemas.ErrorResponseDto;
    };
  };
  /**
   * Deactivating an account ends its session. You cannot grant a system role stronger than your own.
   */
  export type patch_UsersController_update = {
    method: "PATCH";
    path: "/users/{id}";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      path: { id: string };

      body: Schemas.UpdateUserDto;
    };
    responses: {
      200: Schemas.UserResponseDto;
      400: Schemas.ValidationErrorResponseDto | Schemas.ErrorResponseDto;
      401: Schemas.ErrorResponseDto;
      403: Schemas.ErrorResponseDto;
      404: Schemas.ErrorResponseDto;
      409: Schemas.ErrorResponseDto;
    };
  };
  /**
   * Your own account, or any account with the system-level `user:update` permission. Changing your own password needs `currentPassword`; an administrator changing someone else's does not. A new password ends every session of the account. A new phone number or second phone number is not applied: a code is sent to it and `phoneChallenge` / `secondaryPhoneChallenge` is returned; finish with `POST /users/:id/phone/confirm` or `POST /users/:id/secondary-phone/confirm`. The other fields, and removing the second number (`secondaryPhone: null`, which needs `currentPassword` from the owner), are applied at once.
   */
  export type patch_UsersController_updateProfile = {
    method: "PATCH";
    path: "/users/{id}/profile";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      path: { id: string };

      body: Schemas.UpdateUserProfileDto;
    };
    responses: {
      200: Schemas.UpdateUserProfileResponseDto;
      400: Schemas.ValidationErrorResponseDto | Schemas.ErrorResponseDto;
      401: Schemas.ErrorResponseDto;
      403: Schemas.ErrorResponseDto;
      404: Schemas.ErrorResponseDto;
      409: Schemas.ErrorResponseDto;
      429: Schemas.ErrorResponseDto;
    };
  };
  /**
   * Send the same new phone number the code was sent to. Your own account, or any account with the system-level `user:update` permission.
   */
  export type post_UsersController_confirmPhone = {
    method: "POST";
    path: "/users/{id}/phone/confirm";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      path: { id: string };

      body: Schemas.ConfirmPhoneChangeDto;
    };
    responses: {
      200: Schemas.UserResponseDto;
      400: Schemas.ValidationErrorResponseDto | Schemas.ErrorResponseDto;
      401: Schemas.ErrorResponseDto;
      403: Schemas.ErrorResponseDto;
      404: Schemas.ErrorResponseDto;
      409: Schemas.ErrorResponseDto;
      429: Schemas.ErrorResponseDto;
    };
  };
  /**
   * Send the same second phone number the code was sent to. Your own account, or any account with the system-level `user:update` permission.
   */
  export type post_UsersController_confirmSecondaryPhone = {
    method: "POST";
    path: "/users/{id}/secondary-phone/confirm";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      path: { id: string };

      body: Schemas.ConfirmPhoneChangeDto;
    };
    responses: {
      200: Schemas.UserResponseDto;
      400: Schemas.ValidationErrorResponseDto | Schemas.ErrorResponseDto;
      401: Schemas.ErrorResponseDto;
      403: Schemas.ErrorResponseDto;
      404: Schemas.ErrorResponseDto;
      409: Schemas.ErrorResponseDto;
      429: Schemas.ErrorResponseDto;
    };
  };
  export type get_PermissionsController_list = {
    method: "GET";
    path: "/permissions";
    requestFormat: "json";
    responseFormat: "json";
    parameters: never;
    responses: {
      200: Array<Schemas.PermissionDefinitionResponseDto>;
      401: Schemas.ErrorResponseDto;
      403: Schemas.ErrorResponseDto;
    };
  };
  /**
   * Requires `role:read` in the project, or `member:invite` in the active project. In the latter case, only roles the caller may assign are returned.
   */
  export type get_ProjectRolesController_list = {
    method: "GET";
    path: "/project/roles";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      query?: Partial<{ projectId: string }>;
    };
    responses: {
      200: Array<Schemas.RoleResponseDto>;
      400: Schemas.ValidationErrorResponseDto | Schemas.ErrorResponseDto;
      401: Schemas.ErrorResponseDto;
      403: Schemas.ErrorResponseDto;
      404: Schemas.ErrorResponseDto;
      409: Schemas.ErrorResponseDto;
    };
  };
  /**
   * The role belongs to this project only. It can hold only permissions that you hold in this project yourself.
   */
  export type post_ProjectRolesController_create = {
    method: "POST";
    path: "/project/roles";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      query?: Partial<{ projectId: string }>;

      body: Schemas.CreateRoleDto;
    };
    responses: {
      201: Schemas.RoleResponseDto;
      400: Schemas.ValidationErrorResponseDto | Schemas.ErrorResponseDto;
      401: Schemas.ErrorResponseDto;
      403: Schemas.ErrorResponseDto;
      404: Schemas.ErrorResponseDto;
      409: Schemas.ErrorResponseDto;
      422: Schemas.ErrorResponseDto;
    };
  };
  export type get_ProjectRolesController_get = {
    method: "GET";
    path: "/project/roles/{roleId}";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      query?: Partial<{ projectId: string }>;
      path: { roleId: string };
    };
    responses: {
      200: Schemas.RoleResponseDto;
      400: Schemas.ValidationErrorResponseDto | Schemas.ErrorResponseDto;
      401: Schemas.ErrorResponseDto;
      403: Schemas.ErrorResponseDto;
      404: Schemas.ErrorResponseDto;
      409: Schemas.ErrorResponseDto;
    };
  };
  /**
   * Predefined roles cannot be changed. Changes apply to its members immediately.
   */
  export type patch_ProjectRolesController_update = {
    method: "PATCH";
    path: "/project/roles/{roleId}";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      query?: Partial<{ projectId: string }>;
      path: { roleId: string };

      body: Schemas.UpdateRoleDto;
    };
    responses: {
      200: Schemas.RoleResponseDto;
      400: Schemas.ValidationErrorResponseDto | Schemas.ErrorResponseDto;
      401: Schemas.ErrorResponseDto;
      403: Schemas.ErrorResponseDto;
      404: Schemas.ErrorResponseDto;
      409: Schemas.ErrorResponseDto;
      422: Schemas.ErrorResponseDto;
    };
  };
  export type delete_ProjectRolesController_remove = {
    method: "DELETE";
    path: "/project/roles/{roleId}";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      query?: Partial<{ projectId: string }>;
      path: { roleId: string };
    };
    responses: {
      204: unknown;
      400: Schemas.ValidationErrorResponseDto | Schemas.ErrorResponseDto;
      401: Schemas.ErrorResponseDto;
      403: Schemas.ErrorResponseDto;
      404: Schemas.ErrorResponseDto;
      409: Schemas.ErrorResponseDto;
    };
  };
  export type get_SystemRolesController_list = {
    method: "GET";
    path: "/roles/system";
    requestFormat: "json";
    responseFormat: "json";
    parameters: never;
    responses: { 200: Array<Schemas.RoleResponseDto>; 401: Schemas.ErrorResponseDto; 403: Schemas.ErrorResponseDto };
  };
  /**
   * multipart/form-data with one `file` (PDF, JPG, JPEG, PNG or TIFF) plus `title` and, optionally, `description` and `ownerId`. Without `ownerId` the document is for the caller's own owner record in the parcel's project. The owner must hold a share in the parcel. The document starts as `pending`.
   */
  export type post_DocumentController_create = {
    method: "POST";
    path: "/parcels/{parcelId}/documents";
    requestFormat: "form-data";
    responseFormat: "json";
    parameters: {
      path: { parcelId: string };

      body: { file: Blob; title: string; description?: string; ownerId?: string };
    };
    responses: { 201: Schemas.DocumentResponseDto; 404: Schemas.ErrorResponseDto; 422: Schemas.ErrorResponseDto };
  };
  /**
   * Filter by project, parcel, owner, status or title. Owners see their own documents; project members see the project's (e.g. `status=pending` is the review queue).
   */
  export type get_DocumentController_list = {
    method: "GET";
    path: "/documents";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      query?: Partial<{
        page: number;
        limit: number;
        projectId: string;
        parcelId: string;
        ownerId: string;
        status: Schemas.DocumentStatus;
        search: string;
      }>;
    };
    responses: { 200: { items: Array<Schemas.DocumentResponseDto>; total: number; page: number; limit: number } };
  };
  export type get_DocumentController_get = {
    method: "GET";
    path: "/documents/{id}";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      path: { id: string };
    };
    responses: { 200: Schemas.DocumentResponseDto; 404: Schemas.ErrorResponseDto };
  };
  /**
   * An owner can do this only until the document is approved. The file itself never changes: delete the document and upload a new one.
   */
  export type patch_DocumentController_update = {
    method: "PATCH";
    path: "/documents/{id}";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      path: { id: string };

      body: Schemas.UpdateDocumentDto;
    };
    responses: { 200: Schemas.DocumentResponseDto; 404: Schemas.ErrorResponseDto };
  };
  /**
   * A soft delete: the record and the file are kept, the document just disappears from every read. An owner can do this only until the document is approved.
   */
  export type delete_DocumentController_remove = {
    method: "DELETE";
    path: "/documents/{id}";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      path: { id: string };
    };
    responses: { 204: unknown; 404: Schemas.ErrorResponseDto };
  };
  /**
   * The API fetches the file from the file server (which decrypts it), verifies its hash and streams it.
   */
  export type get_DocumentController_download = {
    method: "GET";
    path: "/documents/{id}/file";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      path: { id: string };
    };
    responses: { 200: unknown; 404: unknown };
  };
  export type post_DocumentController_review = {
    method: "POST";
    path: "/documents/{id}/review";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      path: { id: string };
    };
    responses: { 200: Schemas.DocumentResponseDto; 409: Schemas.ErrorResponseDto };
  };
  export type post_DocumentController_approve = {
    method: "POST";
    path: "/documents/{id}/approve";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      path: { id: string };
    };
    responses: { 200: Schemas.DocumentResponseDto; 409: Schemas.ErrorResponseDto };
  };
  export type post_DocumentController_reject = {
    method: "POST";
    path: "/documents/{id}/reject";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      path: { id: string };

      body: Schemas.RejectDocumentDto;
    };
    responses: { 200: Schemas.DocumentResponseDto; 409: Schemas.ErrorResponseDto };
  };
  /**
   * A fixed list. Send `value` when opening a ticket; `label` is for display.
   */
  export type get_TicketController_subjects = {
    method: "GET";
    path: "/tickets/subjects";
    requestFormat: "json";
    responseFormat: "json";
    parameters: never;
    responses: { 200: Array<Schemas.TicketSubjectResponseDto> };
  };
  /**
   * For the caller's own share in the parcel (the owner is never sent). `content` becomes the first message; `documentIds` are documents you uploaded beforehand for this parcel (`POST /parcels/:parcelId/documents`). Only owners open tickets.
   */
  export type post_TicketController_create = {
    method: "POST";
    path: "/tickets";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      body: Schemas.CreateTicketDto;
    };
    responses: {
      201: Schemas.CreateTicketResponseDto;
      403: Schemas.ErrorResponseDto;
      404: Schemas.ErrorResponseDto;
      422: Schemas.ErrorResponseDto;
    };
  };
  /**
   * Without `mine`: the tickets the caller may read, most recently active first (staff: other owners' tickets; an owner: their own). With `mine=true`: only the tickets the caller opened as an owner, newest first. Conversations are not included.
   */
  export type get_TicketController_list = {
    method: "GET";
    path: "/tickets";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      query?: Partial<{
        page: number;
        limit: number;
        projectId: string;
        parcelId: string;
        status: Schemas.TicketStatus;
        subject: Schemas.TicketSubject;
        title: string;
        mine: boolean;
      }>;
    };
    responses: { 200: { items: Array<Schemas.TicketResponseDto>; total: number; page: number; limit: number } };
  };
  export type get_TicketController_get = {
    method: "GET";
    path: "/tickets/{id}";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      path: { id: string };
    };
    responses: { 200: Schemas.TicketResponseDto; 404: Schemas.ErrorResponseDto };
  };
  /**
   * Oldest message first, a page at a time. The first message is the owner's request.
   */
  export type get_TicketController_messages = {
    method: "GET";
    path: "/tickets/{id}/messages";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      query?: Partial<{ page: number; limit: number }>;
      path: { id: string };
    };
    responses: {
      200: { items: Array<Schemas.TicketMessageResponseDto>; total: number; page: number; limit: number };
      404: Schemas.ErrorResponseDto;
    };
  };
  /**
   * The owner of the ticket, or staff who may answer tickets. The sender is the caller. `documentIds` must be documents the caller uploaded for the ticket's parcel and owner. A closed ticket takes no messages.
   */
  export type post_TicketController_send = {
    method: "POST";
    path: "/tickets/{id}/messages";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      path: { id: string };

      body: Schemas.SendTicketMessageDto;
    };
    responses: {
      201: Schemas.TicketMessageResponseDto;
      404: Schemas.ErrorResponseDto;
      409: Schemas.ErrorResponseDto;
      422: Schemas.ErrorResponseDto;
    };
  };
  /**
   * Staff only. Only the transitions listed on `status` are allowed; a closed ticket never changes.
   */
  export type patch_TicketController_changeStatus = {
    method: "PATCH";
    path: "/tickets/{id}/status";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      path: { id: string };

      body: Schemas.ChangeTicketStatusDto;
    };
    responses: {
      200: Schemas.TicketResponseDto;
      403: Schemas.ErrorResponseDto;
      404: Schemas.ErrorResponseDto;
      409: Schemas.ErrorResponseDto;
    };
  };
  /**
   * Staff only. Final: the ticket takes no more messages and is never reopened; an owner who needs more opens a new one.
   */
  export type post_TicketController_close = {
    method: "POST";
    path: "/tickets/{id}/close";
    requestFormat: "json";
    responseFormat: "json";
    parameters: {
      path: { id: string };
    };
    responses: {
      200: Schemas.TicketResponseDto;
      403: Schemas.ErrorResponseDto;
      404: Schemas.ErrorResponseDto;
      409: Schemas.ErrorResponseDto;
    };
  };

  // </Endpoints>
}

// <EndpointByMethod>
export type EndpointByMethod = {
  post: {
    "/auth/register": Endpoints.post_AuthController_register;
    "/auth/register/verify": Endpoints.post_AuthController_verifyRegistration;
    "/auth/login": Endpoints.post_AuthController_login;
    "/auth/logout": Endpoints.post_AuthController_logout;
    "/auth/session/renew": Endpoints.post_AuthController_renew;
    "/auth/password/forgot": Endpoints.post_AuthController_forgotPassword;
    "/auth/password/reset": Endpoints.post_AuthController_resetPassword;
    "/auth/login/otp/request": Endpoints.post_OtpLoginController_request;
    "/auth/login/otp/verify": Endpoints.post_OtpLoginController_verify;
    "/auth/login/methods": Endpoints.post_LoginMethodsController_determine;
    "/projects": Endpoints.post_ProjectController_create;
    "/project/members": Endpoints.post_UserRoleAssignmentsController_add;
    "/boundaries": Endpoints.post_BoundaryController_create;
    "/map/features": Endpoints.post_MapController_create;
    "/regions": Endpoints.post_RegionController_create;
    "/blocks": Endpoints.post_BlockController_create;
    "/parcels": Endpoints.post_ParcelController_create;
    "/parcels/{id}/owners": Endpoints.post_ParcelController_assignOwner;
    "/owners": Endpoints.post_OwnerController_create;
    "/users/{id}/phone/confirm": Endpoints.post_UsersController_confirmPhone;
    "/users/{id}/secondary-phone/confirm": Endpoints.post_UsersController_confirmSecondaryPhone;
    "/project/roles": Endpoints.post_ProjectRolesController_create;
    "/parcels/{parcelId}/documents": Endpoints.post_DocumentController_create;
    "/documents/{id}/review": Endpoints.post_DocumentController_review;
    "/documents/{id}/approve": Endpoints.post_DocumentController_approve;
    "/documents/{id}/reject": Endpoints.post_DocumentController_reject;
    "/tickets": Endpoints.post_TicketController_create;
    "/tickets/{id}/messages": Endpoints.post_TicketController_send;
    "/tickets/{id}/close": Endpoints.post_TicketController_close;
  };
  get: {
    "/auth/me": Endpoints.get_AuthController_me;
    "/audit-logs": Endpoints.get_AuditController_list;
    "/projects": Endpoints.get_ProjectController_list;
    "/projects/{id}": Endpoints.get_ProjectController_get;
    "/project/members": Endpoints.get_UserRoleAssignmentsController_list;
    "/project/members/available": Endpoints.get_UserRoleAssignmentsController_listAvailable;
    "/boundaries": Endpoints.get_BoundaryController_list;
    "/boundaries/{id}/tiles/snapshot": Endpoints.get_BoundaryController_getBoundaryTiles;
    "/boundaries/{id}": Endpoints.get_BoundaryController_get;
    "/boundaries/{id}/location": Endpoints.get_BoundaryController_getLocation;
    "/tiles/{z}/{x}/{y}": Endpoints.get_TilesController_getTile;
    "/tiles/elevation/{z}/{x}/{y}": Endpoints.get_TilesController_getElevationTile;
    "/map/features": Endpoints.get_MapController_getFeatures;
    "/regions": Endpoints.get_RegionController_list;
    "/regions/{id}": Endpoints.get_RegionController_get;
    "/regions/{id}/detail": Endpoints.get_RegionController_getDetail;
    "/regions/{id}/parcels": Endpoints.get_RegionController_listParcels;
    "/regions/{id}/blocks": Endpoints.get_RegionController_listBlocks;
    "/blocks": Endpoints.get_BlockController_list;
    "/blocks/{id}": Endpoints.get_BlockController_get;
    "/blocks/{id}/detail": Endpoints.get_BlockController_getDetail;
    "/blocks/{id}/parcels": Endpoints.get_BlockController_listParcels;
    "/parcels": Endpoints.get_ParcelController_list;
    "/parcels/{id}": Endpoints.get_ParcelController_get;
    "/parcels/{id}/detail": Endpoints.get_ParcelController_getDetail;
    "/parcels/{id}/owners": Endpoints.get_ParcelController_listOwners;
    "/owners": Endpoints.get_OwnerController_list;
    "/owners/{id}": Endpoints.get_OwnerController_get;
    "/owners/{id}/parcels": Endpoints.get_OwnerController_listParcels;
    "/users": Endpoints.get_UsersController_list;
    "/users/{id}": Endpoints.get_UsersController_get;
    "/permissions": Endpoints.get_PermissionsController_list;
    "/project/roles": Endpoints.get_ProjectRolesController_list;
    "/project/roles/{roleId}": Endpoints.get_ProjectRolesController_get;
    "/roles/system": Endpoints.get_SystemRolesController_list;
    "/documents": Endpoints.get_DocumentController_list;
    "/documents/{id}": Endpoints.get_DocumentController_get;
    "/documents/{id}/file": Endpoints.get_DocumentController_download;
    "/tickets/subjects": Endpoints.get_TicketController_subjects;
    "/tickets": Endpoints.get_TicketController_list;
    "/tickets/{id}": Endpoints.get_TicketController_get;
    "/tickets/{id}/messages": Endpoints.get_TicketController_messages;
  };
  put: {
    "/auth/session/project": Endpoints.put_ActiveProjectController_setActiveProject;
  };
  patch: {
    "/projects/{id}": Endpoints.patch_ProjectController_update;
    "/project/members/{userId}": Endpoints.patch_UserRoleAssignmentsController_changeRole;
    "/boundaries/{id}": Endpoints.patch_BoundaryController_update;
    "/map/features/{id}": Endpoints.patch_MapController_update;
    "/regions/{id}": Endpoints.patch_RegionController_update;
    "/blocks/{id}": Endpoints.patch_BlockController_update;
    "/parcels/{id}": Endpoints.patch_ParcelController_update;
    "/parcels/{id}/owners/{ownerId}": Endpoints.patch_ParcelController_updateOwnership;
    "/owners/{id}": Endpoints.patch_OwnerController_update;
    "/users/{id}": Endpoints.patch_UsersController_update;
    "/users/{id}/profile": Endpoints.patch_UsersController_updateProfile;
    "/project/roles/{roleId}": Endpoints.patch_ProjectRolesController_update;
    "/documents/{id}": Endpoints.patch_DocumentController_update;
    "/tickets/{id}/status": Endpoints.patch_TicketController_changeStatus;
  };
  delete: {
    "/projects/{id}": Endpoints.delete_ProjectController_remove;
    "/project/members/{userId}": Endpoints.delete_UserRoleAssignmentsController_remove;
    "/boundaries/{id}": Endpoints.delete_BoundaryController_remove;
    "/map/features/{id}": Endpoints.delete_MapController_remove;
    "/regions/{id}": Endpoints.delete_RegionController_remove;
    "/blocks/{id}": Endpoints.delete_BlockController_remove;
    "/parcels/{id}": Endpoints.delete_ParcelController_remove;
    "/parcels/{id}/owners/{ownerId}": Endpoints.delete_ParcelController_removeOwner;
    "/owners/{id}": Endpoints.delete_OwnerController_remove;
    "/project/roles/{roleId}": Endpoints.delete_ProjectRolesController_remove;
    "/documents/{id}": Endpoints.delete_DocumentController_remove;
  };
};

// </EndpointByMethod>

// <EndpointByMethod.Shorthands>
export type PostEndpoints = EndpointByMethod["post"];
export type GetEndpoints = EndpointByMethod["get"];
export type PutEndpoints = EndpointByMethod["put"];
export type PatchEndpoints = EndpointByMethod["patch"];
export type DeleteEndpoints = EndpointByMethod["delete"];
// </EndpointByMethod.Shorthands>
