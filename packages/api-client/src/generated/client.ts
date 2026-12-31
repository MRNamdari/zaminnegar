// @ts-nocheck
import type * as __TypedOpenapi from "./client.types.js";

import { z } from "zod";

// <Schemas>
export type ErrorResponseDto = __TypedOpenapi.Schemas.ErrorResponseDto;
export const ErrorResponseDto = z.strictObject({
  code: z.string().describe("Stable, machine-readable code"),
  message: z.string(),
  retryAfterSeconds: z
    .number()
    .describe("Present on rate-limit errors (429): seconds until a retry can succeed")
    .optional(),
});

export type ValidationErrorResponseDto = __TypedOpenapi.Schemas.ValidationErrorResponseDto;
export const ValidationErrorResponseDto = z.strictObject({
  statusCode: z.number(),
  message: z
    .union([z.string(), z.array(z.string())])
    .refine(
      (data) =>
        [z.string().safeParse(data).success, z.array(z.string()).safeParse(data).success].filter(Boolean).length === 1,
      { message: "oneOf" },
    )
    .describe("One message, or one per invalid property"),
  error: z.string(),
});

export type RegisterUserDto = __TypedOpenapi.Schemas.RegisterUserDto;
export const RegisterUserDto = z.strictObject({
  username: z
    .string()
    .min(3)
    .max(32)
    .regex(new RegExp("^(?:\\d{10}|(?!\\d+$)[a-z0-9_]{3,32})$"))
    .describe('Lower case letters, digits and "_"; not only digits, unless it is exactly 10 digits. Case-insensitive.'),
  password: z.string().min(10).max(128),
  phone: z
    .string()
    .regex(new RegExp("^(?:\\+98|0098|98|0)?9\\d{9}$"))
    .describe("Iranian mobile number in any common format; stored and returned as E.164 (`+989123456789`)"),
  email: z.email().max(320).describe("Never verified and never used to sign in").optional(),
});

export type OtpDispatchResponseDto = __TypedOpenapi.Schemas.OtpDispatchResponseDto;
export const OtpDispatchResponseDto = z.strictObject({
  expiresAt: z.iso
    .datetime()
    .transform((s) => {
      const d = new Date(s);
      if (Number.isNaN(d.getTime())) throw new Error("Invalid Date");
      return d;
    })
    .describe("The code stops working at this time"),
  resendAvailableAt: z.iso
    .datetime()
    .transform((s) => {
      const d = new Date(s);
      if (Number.isNaN(d.getTime())) throw new Error("Invalid Date");
      return d;
    })
    .describe("A new code can be requested from this time"),
});

export type VerifyRegistrationDto = __TypedOpenapi.Schemas.VerifyRegistrationDto;
export const VerifyRegistrationDto = z.strictObject({
  phone: z
    .string()
    .regex(new RegExp("^(?:\\+98|0098|98|0)?9\\d{9}$"))
    .describe("Iranian mobile number in any common format; stored and returned as E.164 (`+989123456789`)"),
  code: z.string().regex(new RegExp("^[0-9]{6}$")),
});

export type LoginDto = __TypedOpenapi.Schemas.LoginDto;
export const LoginDto = z.strictObject({
  username: z.string().min(3).max(64).describe("Case-insensitive"),
  password: z.string().min(10).max(128),
});

export type UserSummaryDto = __TypedOpenapi.Schemas.UserSummaryDto;
export const UserSummaryDto = z.strictObject({
  id: z.uuid(),
  username: z.string(),
  phone: z.string(),
  email: z.email().nullable(),
});

export type SessionResponseDto = __TypedOpenapi.Schemas.SessionResponseDto;
export const SessionResponseDto = z.strictObject({
  user: UserSummaryDto,
  idleExpiresAt: z.iso
    .datetime()
    .transform((s) => {
      const d = new Date(s);
      if (Number.isNaN(d.getTime())) throw new Error("Invalid Date");
      return d;
    })
    .describe("The session ends here unless it is used before"),
  absoluteExpiresAt: z.iso
    .datetime()
    .transform((s) => {
      const d = new Date(s);
      if (Number.isNaN(d.getTime())) throw new Error("Invalid Date");
      return d;
    })
    .describe("The session ends here no matter how active it is"),
});

export type RoleScope = __TypedOpenapi.Schemas.RoleScope;
export const RoleScope = z.enum(["system", "project"]);

export type RoleSummaryDto = __TypedOpenapi.Schemas.RoleSummaryDto;
export const RoleSummaryDto = z.strictObject({
  id: z.uuid(),
  name: z.string().min(3).max(100),
  displayName: z
    .string()
    .describe("Localized display label for predefined roles; null for custom roles")
    .nullable()
    .describe("Localized display label for predefined roles; null for custom roles"),
  isSystem: z.boolean().describe("Predefined (seeded) role"),
});

export type Resource = __TypedOpenapi.Schemas.Resource;
export const Resource = z.enum([
  "project",
  "boundary",
  "region",
  "block",
  "parcel",
  "owner",
  "ownership",
  "document",
  "ticket",
  "member",
  "role",
  "user",
  "audit",
]);

export type Action = __TypedOpenapi.Schemas.Action;
export const Action = z.enum(["create", "read", "update", "delete", "invite", "review", "approve", "reject", "manage"]);

export type Target = __TypedOpenapi.Schemas.Target;
export const Target = z
  .enum(["own", "others", "any"])
  .describe("Which records: those that relate to the caller (`own`), those that do not (`others`), or all (`any`)");

export type PermissionDto = __TypedOpenapi.Schemas.PermissionDto;
export const PermissionDto = z.strictObject({ resource: Resource, action: Action, target: Target });

export type CurrentRoleAssignmentDto = __TypedOpenapi.Schemas.CurrentRoleAssignmentDto;
export const CurrentRoleAssignmentDto = z.strictObject({
  scope: RoleScope,
  projectId: z
    .uuid()
    .describe("The project the role is held in; null for the system role")
    .nullable()
    .describe("The project the role is held in; null for the system role"),
  role: RoleSummaryDto,
  permissions: z.array(PermissionDto),
});

export type CurrentMembershipDto = __TypedOpenapi.Schemas.CurrentMembershipDto;
export const CurrentMembershipDto = z.strictObject({
  projectId: z.uuid(),
  role: RoleSummaryDto,
  permissions: z.array(PermissionDto),
});

export type CurrentUserResponseDto = __TypedOpenapi.Schemas.CurrentUserResponseDto;
export const CurrentUserResponseDto = z.strictObject({
  id: z.uuid(),
  username: z.string(),
  phone: z.string(),
  secondaryPhone: z
    .string()
    .describe("Verified second phone number; null when there is none")
    .nullable()
    .describe("Verified second phone number; null when there is none"),
  email: z.email().nullable(),
  activeProjectId: z
    .uuid()
    .describe("The project chosen with PUT /auth/session/project; null until chosen")
    .nullable()
    .describe("The project chosen with PUT /auth/session/project; null until chosen"),
  ownerId: z
    .uuid()
    .describe("The caller's owner record in the active project, if one exists")
    .nullable()
    .describe("The caller's owner record in the active project, if one exists"),
  assignments: z
    .array(CurrentRoleAssignmentDto)
    .describe(
      "Every role the caller holds, in projects and on the system. `systemRole`, `systemPermissions` and `memberships` are views of this list",
    ),
  systemRole: RoleSummaryDto.and(z.record(z.string(), z.unknown()).nullable()).nullable(),
  systemPermissions: z.array(PermissionDto).describe("Granted on every project"),
  memberships: z.array(CurrentMembershipDto),
});

export type ForgotPasswordDto = __TypedOpenapi.Schemas.ForgotPasswordDto;
export const ForgotPasswordDto = z.strictObject({
  identifier: z.string().describe("Username, or phone number in any common Iranian format (normalised to E.164)"),
});

export type ResetPasswordDto = __TypedOpenapi.Schemas.ResetPasswordDto;
export const ResetPasswordDto = z.strictObject({
  identifier: z.string().describe("The same username or phone number that requested the code"),
  code: z.string().regex(new RegExp("^[0-9]{6}$")),
  newPassword: z.string().min(10).max(128),
});

export type OtpLoginRequestDto = __TypedOpenapi.Schemas.OtpLoginRequestDto;
export const OtpLoginRequestDto = z.strictObject({
  username: z.string().min(3).max(64).describe("Case-insensitive. For owners it is the national id"),
});

export type OtpLoginVerifyDto = __TypedOpenapi.Schemas.OtpLoginVerifyDto;
export const OtpLoginVerifyDto = z.strictObject({
  username: z.string().min(3).max(64).describe("The username the code was requested for"),
  code: z.string().regex(new RegExp("^[0-9]{6}$")),
});

export type LoginMethodsRequestDto = __TypedOpenapi.Schemas.LoginMethodsRequestDto;
export const LoginMethodsRequestDto = z.strictObject({
  username: z.string().min(3).max(64).describe("Case-insensitive username"),
});

export type LoginMethodsResponseDto = __TypedOpenapi.Schemas.LoginMethodsResponseDto;
export const LoginMethodsResponseDto = z.strictObject({
  passwordAvailable: z.boolean().describe("Whether this account can sign in with a username and password"),
  otpAvailable: z.boolean().describe("Whether this account can sign in with a one-time code right now"),
});

export type SetActiveProjectDto = __TypedOpenapi.Schemas.SetActiveProjectDto;
export const SetActiveProjectDto = z.strictObject({
  projectId: z.uuid().describe("A project you are a member of (or can read at system level)"),
});

export type ActiveProjectResponseDto = __TypedOpenapi.Schemas.ActiveProjectResponseDto;
export const ActiveProjectResponseDto = z.strictObject({ projectId: z.uuid() });

export type AuditAction = __TypedOpenapi.Schemas.AuditAction;
export const AuditAction = z.enum(["create", "update", "delete"]);

export type AuditLogResponseDto = __TypedOpenapi.Schemas.AuditLogResponseDto;
export const AuditLogResponseDto = z.strictObject({
  id: z.uuid(),
  createdAt: z.iso.datetime().transform((s) => {
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) throw new Error("Invalid Date");
    return d;
  }),
  actorId: z
    .record(z.string(), z.unknown())
    .describe("Who made the change; null when nobody did through the API")
    .nullable()
    .describe("Who made the change; null when nobody did through the API"),
  actorUsername: z.string().nullable(),
  action: AuditAction,
  tableName: z.string(),
  recordId: z.string(),
  projectId: z
    .record(z.string(), z.unknown())
    .describe("The project the record belongs to, if any")
    .nullable()
    .describe("The project the record belongs to, if any"),
  changes: z
    .record(z.string(), z.strictObject({ old: z.unknown(), new: z.unknown() }).partial())
    .describe("Per changed column `{ old, new }`; secrets are `[redacted]`, geometries an `md5:` fingerprint"),
  sessionId: z.record(z.string(), z.unknown()).nullable(),
  ip: z.string().nullable(),
  userAgent: z.string().nullable(),
  requestId: z.string().nullable(),
});

export type CreateProjectDto = __TypedOpenapi.Schemas.CreateProjectDto;
export const CreateProjectDto = z.strictObject({
  name: z.string().min(3).max(200),
  description: z.string().max(200).default(""),
});

export type ProjectResponseDto = __TypedOpenapi.Schemas.ProjectResponseDto;
export const ProjectResponseDto = z.strictObject({
  id: z.uuid(),
  name: z.string(),
  description: z.string(),
  createdAt: z.iso.datetime().transform((s) => {
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) throw new Error("Invalid Date");
    return d;
  }),
  updatedAt: z.iso.datetime().transform((s) => {
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) throw new Error("Invalid Date");
    return d;
  }),
  ownersCount: z.number(),
  regionsCount: z.number(),
  blocksCount: z.number(),
  parcelsCount: z.number(),
});

export type UpdateProjectDto = __TypedOpenapi.Schemas.UpdateProjectDto;
export const UpdateProjectDto = z
  .strictObject({ name: z.string().min(3).max(200), description: z.string().max(200).default("") })
  .partial();

export type MemberResponseDto = __TypedOpenapi.Schemas.MemberResponseDto;
export const MemberResponseDto = z.strictObject({
  projectId: z.uuid(),
  userId: z.uuid(),
  username: z.string(),
  phone: z.string().describe("Present only for yourself and for callers with system-level access").optional(),
  email: z
    .email()
    .describe("Present only for yourself and for callers with system-level access")
    .nullable()
    .describe("Present only for yourself and for callers with system-level access")
    .optional(),
  roleId: z.uuid(),
  roleName: z.string(),
  roleDisplayName: z
    .string()
    .describe("Localized display label for predefined roles; null for custom roles")
    .nullable()
    .describe("Localized display label for predefined roles; null for custom roles"),
  roleIsSystem: z.boolean(),
  createdAt: z.iso.datetime().transform((s) => {
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) throw new Error("Invalid Date");
    return d;
  }),
  updatedAt: z.iso.datetime().transform((s) => {
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) throw new Error("Invalid Date");
    return d;
  }),
});

export type ProjectInviteCandidateDto = __TypedOpenapi.Schemas.ProjectInviteCandidateDto;
export const ProjectInviteCandidateDto = z.strictObject({ username: z.string() });

export type AddMemberDto = __TypedOpenapi.Schemas.AddMemberDto;
export const AddMemberDto = z.strictObject({
  username: z
    .string()
    .regex(new RegExp("^(?:\\d{10}|(?!\\d+$)[a-z0-9_]{3,32})$"))
    .describe("Username of an active, phone-verified account"),
  roleId: z.uuid().describe("A predefined project role or a custom role of this project"),
});

export type UpdateMemberDto = __TypedOpenapi.Schemas.UpdateMemberDto;
export const UpdateMemberDto = z.strictObject({
  roleId: z.uuid().describe("A predefined project role or a custom role of this project"),
});

export type CreateBoundaryDto = __TypedOpenapi.Schemas.CreateBoundaryDto;
export const CreateBoundaryDto = z.strictObject({
  projectId: z.uuid(),
  name: z.string().min(3).max(200),
  geometry: z
    .strictObject({
      type: z.enum(["MultiPolygon", "Polygon"]),
      coordinates: z.array(z.array(z.array(z.array(z.number())))),
    })
    .partial()
    .describe("GeoJSON MultiPolygon, WGS 84, [longitude, latitude]"),
  manualAreaM2: z
    .number()
    .min(0)
    .describe(
      "User-assigned area in square meters. Optional; when null the geodesic area computed from the geometry is reported as areaM2. On update, send null to clear it.",
    )
    .nullable()
    .describe(
      "User-assigned area in square meters. Optional; when null the geodesic area computed from the geometry is reported as areaM2. On update, send null to clear it.",
    )
    .optional(),
});

export type BoundaryResponseDto = __TypedOpenapi.Schemas.BoundaryResponseDto;
export const BoundaryResponseDto = z.strictObject({
  id: z.uuid(),
  projectId: z.uuid(),
  name: z.string(),
  geometry: z
    .strictObject({
      type: z.enum(["MultiPolygon", "Polygon"]),
      coordinates: z.array(z.array(z.array(z.array(z.number())))),
    })
    .partial()
    .describe("GeoJSON MultiPolygon, WGS 84, [longitude, latitude]"),
  computedAreaM2: z.number().describe("Geodesic area in square meters, computed from the geometry"),
  manualAreaM2: z
    .number()
    .describe("Area assigned by the user; null when none was supplied")
    .nullable()
    .describe("Area assigned by the user; null when none was supplied"),
  areaM2: z.number().describe("manualAreaM2 when set, otherwise computedAreaM2"),
  createdAt: z.iso.datetime().transform((s) => {
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) throw new Error("Invalid Date");
    return d;
  }),
  updatedAt: z.iso.datetime().transform((s) => {
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) throw new Error("Invalid Date");
    return d;
  }),
});

export type BoundarySnapshotResponseDto = __TypedOpenapi.Schemas.BoundarySnapshotResponseDto;
export const BoundarySnapshotResponseDto = z.strictObject({
  height: z.number().int().describe("Height of the snapshot image in pixels"),
  width: z.number().int().describe("Width of the snapshot image in pixels"),
  image: z
    .custom<Blob>((v) => typeof Blob !== "undefined" && v instanceof Blob)
    .describe("Satellite snapshot image encoded as a base64 string"),
  d: z.string().describe("SVG path data for the boundary overlay, in snapshot pixels"),
});

export type BoundaryLocationResponseDto = __TypedOpenapi.Schemas.BoundaryLocationResponseDto;
export const BoundaryLocationResponseDto = z.strictObject({
  type: z.literal("Point"),
  coordinates: z.array(z.number()).min(2).max(2).describe("Geographic location in WGS 84, [longitude, latitude]"),
});

export type UpdateBoundaryDto = __TypedOpenapi.Schemas.UpdateBoundaryDto;
export const UpdateBoundaryDto = z
  .strictObject({
    name: z.string().min(3).max(200),
    geometry: z
      .strictObject({
        type: z.enum(["MultiPolygon", "Polygon"]),
        coordinates: z.array(z.array(z.array(z.array(z.number())))),
      })
      .partial()
      .describe("GeoJSON MultiPolygon, WGS 84, [longitude, latitude]"),
    manualAreaM2: z
      .number()
      .min(0)
      .describe(
        "User-assigned area in square meters. Optional; when null the geodesic area computed from the geometry is reported as areaM2. On update, send null to clear it.",
      )
      .nullable()
      .describe(
        "User-assigned area in square meters. Optional; when null the geodesic area computed from the geometry is reported as areaM2. On update, send null to clear it.",
      ),
  })
  .partial();

export type MapFeatureGeometryResponseDto = __TypedOpenapi.Schemas.MapFeatureGeometryResponseDto;
export const MapFeatureGeometryResponseDto = z.strictObject({
  type: z.literal("Polygon"),
  coordinates: z.array(z.array(z.array(z.number()))),
});

export type MapFeaturePropertiesResponseDto = __TypedOpenapi.Schemas.MapFeaturePropertiesResponseDto;
export const MapFeaturePropertiesResponseDto = z.strictObject({
  level: z.enum(["region", "block", "parcel"]),
  name: z.string(),
  areaHa: z.number().describe("areaM2 in hectares"),
  parentId: z.uuid().nullable(),
  boundaryId: z.uuid(),
  status: z.enum(["active", "inactive"]),
  areaM2: z.number().describe("The boundary's manualAreaM2 when set, otherwise its computedAreaM2"),
  computedAreaM2: z.number().describe("Geodesic area computed from the geometry"),
  manualAreaM2: z
    .number()
    .describe("Area assigned by the user; null when none was supplied")
    .nullable()
    .describe("Area assigned by the user; null when none was supplied"),
  description: z.string().optional(),
});

export type MapFeatureResponseDto = __TypedOpenapi.Schemas.MapFeatureResponseDto;
export const MapFeatureResponseDto = z.strictObject({
  type: z.literal("Feature"),
  id: z.uuid(),
  geometry: MapFeatureGeometryResponseDto,
  properties: MapFeaturePropertiesResponseDto,
});

export type MapFeaturesResponseDto = __TypedOpenapi.Schemas.MapFeaturesResponseDto;
export const MapFeaturesResponseDto = z.strictObject({
  type: z.literal("FeatureCollection"),
  features: z.array(MapFeatureResponseDto),
});

export type MapPolygon = __TypedOpenapi.Schemas.MapPolygon;
export const MapPolygon = z.strictObject({
  type: z.literal("Polygon"),
  coordinates: z
    .array(z.array(z.array(z.number())))
    .describe(
      "Rings of [longitude, latitude]. The first ring is the outline, later rings are holes. Rings are closed.",
    ),
});

export type CreateMapFeatureDto = __TypedOpenapi.Schemas.CreateMapFeatureDto;
export const CreateMapFeatureDto = z.strictObject({
  level: z.enum(["region", "block", "parcel"]),
  name: z.string().min(3).max(200),
  description: z.string().describe("Ignored for parcels, which have no description").optional(),
  status: z.enum(["active", "inactive"]).optional(),
  geometry: MapPolygon,
  manualAreaM2: z
    .number()
    .min(0)
    .describe(
      "User-assigned area in square meters. Optional; when null the geodesic area computed from the geometry is reported as areaM2. On update, send null to clear it.",
    )
    .nullable()
    .describe(
      "User-assigned area in square meters. Optional; when null the geodesic area computed from the geometry is reported as areaM2. On update, send null to clear it.",
    )
    .optional(),
});

export type UpdateMapFeatureDto = __TypedOpenapi.Schemas.UpdateMapFeatureDto;
export const UpdateMapFeatureDto = z
  .strictObject({
    name: z.string().max(200),
    description: z.string().describe("Ignored for parcels, which have no description"),
    status: z.enum(["active", "inactive"]),
    geometry: MapPolygon,
    manualAreaM2: z
      .number()
      .min(0)
      .describe(
        "User-assigned area in square meters. Optional; when null the geodesic area computed from the geometry is reported as areaM2. On update, send null to clear it.",
      )
      .nullable()
      .describe(
        "User-assigned area in square meters. Optional; when null the geodesic area computed from the geometry is reported as areaM2. On update, send null to clear it.",
      ),
  })
  .partial();

export type RegionStatus = __TypedOpenapi.Schemas.RegionStatus;
export const RegionStatus = z.enum(["active", "inactive"]);

export type CreateRegionDto = __TypedOpenapi.Schemas.CreateRegionDto;
export const CreateRegionDto = z.strictObject({
  name: z.string().min(3).max(200),
  description: z.string().max(200).default(""),
  status: RegionStatus.optional(),
  boundaryId: z.uuid().describe("Existing draft boundary to use instead of geometry").optional(),
  geometry: z
    .strictObject({
      type: z.enum(["MultiPolygon", "Polygon"]),
      coordinates: z.array(z.array(z.array(z.array(z.number())))),
    })
    .partial()
    .describe("GeoJSON MultiPolygon, WGS 84, [longitude, latitude]")
    .optional(),
  manualAreaM2: z
    .number()
    .min(0)
    .describe(
      "User-assigned area in square meters. Optional; when null the geodesic area computed from the geometry is reported as areaM2. On update, send null to clear it.",
    )
    .nullable()
    .describe(
      "User-assigned area in square meters. Optional; when null the geodesic area computed from the geometry is reported as areaM2. On update, send null to clear it.",
    )
    .optional(),
});

export type RegionResponseDto = __TypedOpenapi.Schemas.RegionResponseDto;
export const RegionResponseDto = z.strictObject({
  id: z.uuid(),
  projectId: z.uuid(),
  boundaryId: z.uuid(),
  name: z.string(),
  description: z.string(),
  status: RegionStatus,
  areaM2: z
    .number()
    .describe("Area in square meters: the boundary's manualAreaM2 when set, otherwise its computedAreaM2"),
  createdAt: z.iso.datetime().transform((s) => {
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) throw new Error("Invalid Date");
    return d;
  }),
  updatedAt: z.iso.datetime().transform((s) => {
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) throw new Error("Invalid Date");
    return d;
  }),
  blocksCount: z.number().int().describe("Number of blocks in the region. Only present in list responses").optional(),
  parcelsCount: z.number().int().describe("Number of parcels in the region. Only present in list responses").optional(),
});

export type BlockStatus = __TypedOpenapi.Schemas.BlockStatus;
export const BlockStatus = z.enum(["active", "inactive"]);

export type BlockResponseDto = __TypedOpenapi.Schemas.BlockResponseDto;
export const BlockResponseDto = z.strictObject({
  id: z.uuid(),
  projectId: z.uuid(),
  regionId: z.uuid().describe("Derived from the block outline by the database"),
  boundaryId: z.uuid(),
  name: z.string(),
  description: z.string(),
  status: BlockStatus,
  areaM2: z
    .number()
    .describe("Area in square meters: the boundary's manualAreaM2 when set, otherwise its computedAreaM2"),
  createdAt: z.iso.datetime().transform((s) => {
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) throw new Error("Invalid Date");
    return d;
  }),
  updatedAt: z.iso.datetime().transform((s) => {
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) throw new Error("Invalid Date");
    return d;
  }),
  parcelsCount: z.number().int().describe("Number of parcels in the block. Only present in list responses").optional(),
  region: RegionResponseDto.optional(),
  boundary: BoundaryResponseDto.optional(),
});

export type ParcelStatus = __TypedOpenapi.Schemas.ParcelStatus;
export const ParcelStatus = z.enum(["active", "inactive"]);

export type OwnerResponseDto = __TypedOpenapi.Schemas.OwnerResponseDto;
export const OwnerResponseDto = z.strictObject({
  id: z.uuid(),
  projectId: z.uuid(),
  userId: z.uuid(),
  name: z.string(),
  phone: z.string().nullable().optional(),
  email: z.string().nullable().optional(),
  secondPhoneNumber: z.string().nullable().optional(),
  notes: z.string().nullable().optional(),
  nationalId: z.string(),
  dateOfBirth: z.iso
    .date()
    .transform((s) => {
      const d = new Date(s);
      if (Number.isNaN(d.getTime())) throw new Error("Invalid Date");
      return d;
    })
    .nullable()
    .optional(),
  fatherName: z.string().nullable().optional(),
  status: z.enum(["active", "inactive", "pending"]),
  type: z.enum(["representative", "heir", "owner"]),
  parcelsCount: z.number(),
  totalArea: z.number(),
  createdAt: z.iso.datetime().transform((s) => {
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) throw new Error("Invalid Date");
    return d;
  }),
  updatedAt: z.iso.datetime().transform((s) => {
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) throw new Error("Invalid Date");
    return d;
  }),
});

export type OwnershipWithOwnerResponseDto = __TypedOpenapi.Schemas.OwnershipWithOwnerResponseDto;
export const OwnershipWithOwnerResponseDto = z.strictObject({
  parcelId: z.uuid(),
  ownerId: z.uuid(),
  sharePct: z.number().min(0.0001).max(100),
  createdAt: z.iso.datetime().transform((s) => {
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) throw new Error("Invalid Date");
    return d;
  }),
  updatedAt: z.iso.datetime().transform((s) => {
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) throw new Error("Invalid Date");
    return d;
  }),
  owner: OwnerResponseDto,
});

export type ParcelResponseDto = __TypedOpenapi.Schemas.ParcelResponseDto;
export const ParcelResponseDto = z.strictObject({
  id: z.uuid(),
  projectId: z.uuid(),
  regionId: z.uuid().describe("Derived from the parcel outline by the database"),
  blockId: z
    .uuid()
    .describe("Derived from the parcel outline by the database; null when no block contains the parcel")
    .nullable()
    .describe("Derived from the parcel outline by the database; null when no block contains the parcel")
    .optional(),
  boundaryId: z.uuid(),
  name: z.string(),
  status: ParcelStatus,
  areaM2: z
    .number()
    .describe("Area in square meters: the boundary's manualAreaM2 when set, otherwise its computedAreaM2"),
  location: BoundaryLocationResponseDto,
  regionOccupancyPct: z.number().min(0).max(100).describe("% of the region this parcel occupies"),
  blockOccupancyPct: z
    .number()
    .min(0)
    .max(100)
    .describe("% of the block this parcel occupies")
    .nullable()
    .describe("% of the block this parcel occupies")
    .optional(),
  createdAt: z.iso.datetime().transform((s) => {
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) throw new Error("Invalid Date");
    return d;
  }),
  updatedAt: z.iso.datetime().transform((s) => {
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) throw new Error("Invalid Date");
    return d;
  }),
  ownershipsCount: z
    .number()
    .int()
    .describe("Number of owners holding a share. Only present in list responses")
    .optional(),
  ownerships: z.array(OwnershipWithOwnerResponseDto).describe("Only present in list responses").optional(),
  region: RegionResponseDto.optional(),
  block: BlockResponseDto.and(z.record(z.string(), z.unknown()).nullable())
    .describe("Only present in list responses; null when the parcel is in no block")
    .nullable()
    .describe("Only present in list responses; null when the parcel is in no block")
    .optional(),
  boundary: BoundaryResponseDto.and(z.record(z.string(), z.unknown()).nullable()).nullable().optional(),
});

export type RegionDetailResponseDto = __TypedOpenapi.Schemas.RegionDetailResponseDto;
export const RegionDetailResponseDto = z.strictObject({
  id: z.uuid(),
  projectId: z.uuid(),
  boundaryId: z.uuid(),
  name: z.string(),
  description: z.string(),
  status: RegionStatus,
  areaM2: z
    .number()
    .describe("Area in square meters: the boundary's manualAreaM2 when set, otherwise its computedAreaM2"),
  createdAt: z.iso.datetime().transform((s) => {
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) throw new Error("Invalid Date");
    return d;
  }),
  updatedAt: z.iso.datetime().transform((s) => {
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) throw new Error("Invalid Date");
    return d;
  }),
  blocksCount: z.number().int().describe("Number of blocks in the region. Only present in list responses").optional(),
  parcelsCount: z.number().int().describe("Number of parcels in the region. Only present in list responses").optional(),
  project: ProjectResponseDto,
  boundary: BoundaryResponseDto,
  blocks: z.array(BlockResponseDto),
  parcels: z.array(ParcelResponseDto),
});

export type UpdateRegionDto = __TypedOpenapi.Schemas.UpdateRegionDto;
export const UpdateRegionDto = z
  .strictObject({
    name: z.string().min(3).max(200),
    description: z.string().max(200).default(""),
    status: RegionStatus,
    geometry: z
      .strictObject({
        type: z.enum(["MultiPolygon", "Polygon"]),
        coordinates: z.array(z.array(z.array(z.array(z.number())))),
      })
      .partial()
      .describe("GeoJSON MultiPolygon, WGS 84, [longitude, latitude]"),
    manualAreaM2: z
      .number()
      .min(0)
      .describe(
        "User-assigned area in square meters. Optional; when null the geodesic area computed from the geometry is reported as areaM2. On update, send null to clear it.",
      )
      .nullable()
      .describe(
        "User-assigned area in square meters. Optional; when null the geodesic area computed from the geometry is reported as areaM2. On update, send null to clear it.",
      ),
  })
  .partial();

export type CreateBlockDto = __TypedOpenapi.Schemas.CreateBlockDto;
export const CreateBlockDto = z.strictObject({
  name: z.string().min(3).max(200),
  description: z.string().max(200).default(""),
  status: BlockStatus.optional(),
  boundaryId: z.uuid().describe("Existing draft boundary to use instead of geometry").optional(),
  geometry: z
    .strictObject({
      type: z.enum(["MultiPolygon", "Polygon"]),
      coordinates: z.array(z.array(z.array(z.array(z.number())))),
    })
    .partial()
    .describe("GeoJSON MultiPolygon, WGS 84, [longitude, latitude]")
    .optional(),
  manualAreaM2: z
    .number()
    .min(0)
    .describe(
      "User-assigned area in square meters. Optional; when null the geodesic area computed from the geometry is reported as areaM2. On update, send null to clear it.",
    )
    .nullable()
    .describe(
      "User-assigned area in square meters. Optional; when null the geodesic area computed from the geometry is reported as areaM2. On update, send null to clear it.",
    )
    .optional(),
});

export type BlockDetailResponseDto = __TypedOpenapi.Schemas.BlockDetailResponseDto;
export const BlockDetailResponseDto = z.strictObject({
  id: z.uuid(),
  projectId: z.uuid(),
  regionId: z.uuid().describe("Derived from the block outline by the database"),
  boundaryId: z.uuid(),
  name: z.string(),
  description: z.string(),
  status: BlockStatus,
  areaM2: z
    .number()
    .describe("Area in square meters: the boundary's manualAreaM2 when set, otherwise its computedAreaM2"),
  createdAt: z.iso.datetime().transform((s) => {
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) throw new Error("Invalid Date");
    return d;
  }),
  updatedAt: z.iso.datetime().transform((s) => {
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) throw new Error("Invalid Date");
    return d;
  }),
  parcelsCount: z.number().int().describe("Number of parcels in the block. Only present in list responses").optional(),
  boundary: BoundaryResponseDto,
  project: ProjectResponseDto,
  region: RegionResponseDto,
  parcels: z.array(ParcelResponseDto),
});

export type UpdateBlockDto = __TypedOpenapi.Schemas.UpdateBlockDto;
export const UpdateBlockDto = z
  .strictObject({
    name: z.string().min(3).max(200),
    description: z.string().max(200).default(""),
    status: BlockStatus,
    geometry: z
      .strictObject({
        type: z.enum(["MultiPolygon", "Polygon"]),
        coordinates: z.array(z.array(z.array(z.array(z.number())))),
      })
      .partial()
      .describe("GeoJSON MultiPolygon, WGS 84, [longitude, latitude]"),
    manualAreaM2: z
      .number()
      .min(0)
      .describe(
        "User-assigned area in square meters. Optional; when null the geodesic area computed from the geometry is reported as areaM2. On update, send null to clear it.",
      )
      .nullable()
      .describe(
        "User-assigned area in square meters. Optional; when null the geodesic area computed from the geometry is reported as areaM2. On update, send null to clear it.",
      ),
  })
  .partial();

export type CreateParcelDto = __TypedOpenapi.Schemas.CreateParcelDto;
export const CreateParcelDto = z.strictObject({
  name: z.string().min(3).max(200),
  status: ParcelStatus.optional(),
  boundaryId: z.uuid().describe("Existing draft boundary to use instead of geometry").optional(),
  geometry: z
    .strictObject({
      type: z.enum(["MultiPolygon", "Polygon"]),
      coordinates: z.array(z.array(z.array(z.array(z.number())))),
    })
    .partial()
    .describe("GeoJSON MultiPolygon, WGS 84, [longitude, latitude]")
    .optional(),
  manualAreaM2: z
    .number()
    .min(0)
    .describe(
      "User-assigned area in square meters. Optional; when null the geodesic area computed from the geometry is reported as areaM2. On update, send null to clear it.",
    )
    .nullable()
    .describe(
      "User-assigned area in square meters. Optional; when null the geodesic area computed from the geometry is reported as areaM2. On update, send null to clear it.",
    )
    .optional(),
});

export type ParcelDetailResponseDto = __TypedOpenapi.Schemas.ParcelDetailResponseDto;
export const ParcelDetailResponseDto = z.strictObject({
  id: z.uuid(),
  projectId: z.uuid(),
  regionId: z.uuid().describe("Derived from the parcel outline by the database"),
  blockId: z
    .uuid()
    .describe("Derived from the parcel outline by the database; null when no block contains the parcel")
    .nullable()
    .describe("Derived from the parcel outline by the database; null when no block contains the parcel")
    .optional(),
  boundaryId: z.uuid(),
  name: z.string(),
  status: ParcelStatus,
  areaM2: z
    .number()
    .describe("Area in square meters: the boundary's manualAreaM2 when set, otherwise its computedAreaM2"),
  location: BoundaryLocationResponseDto,
  regionOccupancyPct: z.number().min(0).max(100).describe("% of the region this parcel occupies"),
  blockOccupancyPct: z
    .number()
    .min(0)
    .max(100)
    .describe("% of the block this parcel occupies")
    .nullable()
    .describe("% of the block this parcel occupies")
    .optional(),
  createdAt: z.iso.datetime().transform((s) => {
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) throw new Error("Invalid Date");
    return d;
  }),
  updatedAt: z.iso.datetime().transform((s) => {
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) throw new Error("Invalid Date");
    return d;
  }),
  ownershipsCount: z.number().int().describe("Number of owners holding a share"),
  boundary: BoundaryResponseDto.and(z.record(z.string(), z.unknown()).nullable()).nullable(),
  project: ProjectResponseDto,
  region: RegionResponseDto,
  block: BlockResponseDto.and(z.record(z.string(), z.unknown()).nullable()).nullable(),
  ownerships: z.array(OwnershipWithOwnerResponseDto),
});

export type UpdateParcelDto = __TypedOpenapi.Schemas.UpdateParcelDto;
export const UpdateParcelDto = z
  .strictObject({
    name: z.string().min(3).max(200),
    status: ParcelStatus,
    geometry: z
      .strictObject({
        type: z.enum(["MultiPolygon", "Polygon"]),
        coordinates: z.array(z.array(z.array(z.array(z.number())))),
      })
      .partial()
      .describe("GeoJSON MultiPolygon, WGS 84, [longitude, latitude]"),
    manualAreaM2: z
      .number()
      .min(0)
      .describe(
        "User-assigned area in square meters. Optional; when null the geodesic area computed from the geometry is reported as areaM2. On update, send null to clear it.",
      )
      .nullable()
      .describe(
        "User-assigned area in square meters. Optional; when null the geodesic area computed from the geometry is reported as areaM2. On update, send null to clear it.",
      ),
  })
  .partial();

export type AssignOwnerDto = __TypedOpenapi.Schemas.AssignOwnerDto;
export const AssignOwnerDto = z.strictObject({
  ownerId: z.uuid().describe("Must belong to the same project as the parcel"),
  sharePct: z.number().min(0.0001).max(100).describe("Percent of the parcel; all shares of a parcel sum to ≤ 100"),
});

export type OwnershipResponseDto = __TypedOpenapi.Schemas.OwnershipResponseDto;
export const OwnershipResponseDto = z.strictObject({
  parcelId: z.uuid(),
  ownerId: z.uuid(),
  sharePct: z.number().min(0.0001).max(100),
  createdAt: z.iso.datetime().transform((s) => {
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) throw new Error("Invalid Date");
    return d;
  }),
  updatedAt: z.iso.datetime().transform((s) => {
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) throw new Error("Invalid Date");
    return d;
  }),
});

export type UpdateOwnershipDto = __TypedOpenapi.Schemas.UpdateOwnershipDto;
export const UpdateOwnershipDto = z.strictObject({
  sharePct: z.number().min(0.0001).max(100).describe("Percent of the parcel; all shares of a parcel sum to ≤ 100"),
});

export type CreateOwnerDto = __TypedOpenapi.Schemas.CreateOwnerDto;
export const CreateOwnerDto = z.strictObject({
  name: z.string().min(3).max(200),
  phone: z.string().max(50).nullable().optional(),
  email: z.string().max(320).nullable().optional(),
  secondPhoneNumber: z
    .string()
    .max(50)
    .describe("A second Iranian mobile number of the owner. Entered by staff, so it counts as verified")
    .nullable()
    .describe("A second Iranian mobile number of the owner. Entered by staff, so it counts as verified")
    .optional(),
  notes: z.string().nullable().optional(),
  nationalId: z
    .string()
    .describe("Ten digits. It is also the username of the owner's account and its initial password"),
  dateOfBirth: z.iso
    .date()
    .transform((s) => {
      const d = new Date(s);
      if (Number.isNaN(d.getTime())) throw new Error("Invalid Date");
      return d;
    })
    .nullable()
    .optional(),
  fatherName: z.string().max(200).nullable().optional(),
  status: z.enum(["active", "inactive", "pending"]).default("pending"),
  type: z.enum(["representative", "heir", "owner"]).default("owner"),
});

export type UpdateOwnerDto = __TypedOpenapi.Schemas.UpdateOwnerDto;
export const UpdateOwnerDto = z
  .strictObject({
    name: z.string().min(3).max(200),
    phone: z.string().max(50).nullable(),
    email: z.string().max(320).nullable(),
    secondPhoneNumber: z
      .string()
      .max(50)
      .describe("A second Iranian mobile number of the owner. Entered by staff, so it counts as verified")
      .nullable()
      .describe("A second Iranian mobile number of the owner. Entered by staff, so it counts as verified"),
    notes: z.string().nullable(),
    nationalId: z
      .string()
      .describe("Ten digits. It is also the username of the owner's account and its initial password"),
    dateOfBirth: z.iso
      .date()
      .transform((s) => {
        const d = new Date(s);
        if (Number.isNaN(d.getTime())) throw new Error("Invalid Date");
        return d;
      })
      .nullable(),
    fatherName: z.string().max(200).nullable(),
    status: z.enum(["active", "inactive", "pending"]).default("pending"),
    type: z.enum(["representative", "heir", "owner"]).default("owner"),
  })
  .partial();

export type OwnershipWithParcelResponseDto = __TypedOpenapi.Schemas.OwnershipWithParcelResponseDto;
export const OwnershipWithParcelResponseDto = z.strictObject({
  parcelId: z.uuid(),
  ownerId: z.uuid(),
  sharePct: z.number().min(0.0001).max(100),
  createdAt: z.iso.datetime().transform((s) => {
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) throw new Error("Invalid Date");
    return d;
  }),
  updatedAt: z.iso.datetime().transform((s) => {
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) throw new Error("Invalid Date");
    return d;
  }),
  parcel: ParcelResponseDto,
});

export type UserResponseDto = __TypedOpenapi.Schemas.UserResponseDto;
export const UserResponseDto = z.strictObject({
  id: z.uuid(),
  username: z.string(),
  phone: z.string().nullable(),
  phoneVerifiedAt: z.iso
    .datetime()
    .transform((s) => {
      const d = new Date(s);
      if (Number.isNaN(d.getTime())) throw new Error("Invalid Date");
      return d;
    })
    .describe("Null until registration is finished")
    .nullable()
    .describe("Null until registration is finished"),
  secondaryPhone: z
    .string()
    .describe("Verified second phone number; null when there is none")
    .nullable()
    .describe("Verified second phone number; null when there is none"),
  email: z.email().nullable(),
  isActive: z.boolean(),
  systemRoleId: z.uuid().nullable(),
  createdAt: z.iso.datetime().transform((s) => {
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) throw new Error("Invalid Date");
    return d;
  }),
  updatedAt: z.iso.datetime().transform((s) => {
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) throw new Error("Invalid Date");
    return d;
  }),
});

export type UpdateUserDto = __TypedOpenapi.Schemas.UpdateUserDto;
export const UpdateUserDto = z
  .strictObject({
    isActive: z.boolean().describe("Deactivating an account also ends its session"),
    systemRoleId: z
      .uuid()
      .describe("A system role, or null to remove it")
      .nullable()
      .describe("A system role, or null to remove it"),
  })
  .partial();

export type UpdateUserProfileDto = __TypedOpenapi.Schemas.UpdateUserProfileDto;
export const UpdateUserProfileDto = z
  .strictObject({
    username: z
      .string()
      .min(3)
      .max(32)
      .regex(new RegExp("^(?:\\d{10}|(?!\\d+$)[a-z0-9_]{3,32})$"))
      .describe('Lower case letters, digits and "_"; not only digits. Case-insensitive.'),
    email: z.email().max(320).describe("null removes the email").nullable().describe("null removes the email"),
    currentPassword: z
      .string()
      .describe(
        "Required to change your own password or to remove your own second phone number. Ignored when an administrator changes another account.",
      ),
    newPassword: z.string().min(10).max(128).describe("Ends every session of the account"),
    phone: z
      .string()
      .describe(
        "Iranian mobile number in any common format. It is not applied yet: a code is sent to it, then `POST /users/:id/phone/confirm` applies it.",
      ),
    secondaryPhone: z
      .string()
      .describe(
        "A second Iranian mobile number, verified the same way as `phone` (a code is sent to it; finish with `POST /users/:id/secondary-phone/confirm`). null removes it at once; the owner must then send `currentPassword`. It can never be a number that is already anyone's primary or second number.",
      )
      .nullable()
      .describe(
        "A second Iranian mobile number, verified the same way as `phone` (a code is sent to it; finish with `POST /users/:id/secondary-phone/confirm`). null removes it at once; the owner must then send `currentPassword`. It can never be a number that is already anyone's primary or second number.",
      ),
  })
  .partial();

export type UpdateUserProfileResponseDto = __TypedOpenapi.Schemas.UpdateUserProfileResponseDto;
export const UpdateUserProfileResponseDto = z.strictObject({
  user: UserResponseDto,
  phoneChallenge: OtpDispatchResponseDto.and(z.record(z.string(), z.unknown()).nullable())
    .describe("Present when a new primary phone number was requested: the code that was sent to it")
    .nullable()
    .describe("Present when a new primary phone number was requested: the code that was sent to it"),
  secondaryPhoneChallenge: OtpDispatchResponseDto.and(z.record(z.string(), z.unknown()).nullable())
    .describe("Present when a new second phone number was requested: the code that was sent to it")
    .nullable()
    .describe("Present when a new second phone number was requested: the code that was sent to it"),
});

export type ConfirmPhoneChangeDto = __TypedOpenapi.Schemas.ConfirmPhoneChangeDto;
export const ConfirmPhoneChangeDto = z.strictObject({
  phone: z
    .string()
    .regex(new RegExp("^(?:\\+98|0098|98|0)?9\\d{9}$"))
    .describe("Iranian mobile number in any common format; stored and returned as E.164 (`+989123456789`)"),
  code: z.string().regex(new RegExp("^[0-9]{6}$")),
});

export type PermissionDefinitionResponseDto = __TypedOpenapi.Schemas.PermissionDefinitionResponseDto;
export const PermissionDefinitionResponseDto = z.strictObject({
  resource: Resource,
  action: Action,
  target: Target,
  description: z.string(),
  projectAssignable: z.boolean().describe("False when only a system role may hold the permission"),
});

export type RoleResponseDto = __TypedOpenapi.Schemas.RoleResponseDto;
export const RoleResponseDto = z.strictObject({
  id: z.uuid(),
  name: z.string(),
  displayName: z
    .string()
    .describe("Localized display label for predefined roles; null for custom roles")
    .nullable()
    .describe("Localized display label for predefined roles; null for custom roles"),
  description: z.string(),
  scope: RoleScope,
  isSystem: z.boolean().describe("Predefined (seeded) roles cannot be changed or deleted"),
  projectId: z
    .uuid()
    .describe("The project a custom role belongs to; null for predefined roles")
    .nullable()
    .describe("The project a custom role belongs to; null for predefined roles"),
  permissions: z.array(PermissionDto),
  createdAt: z.iso.datetime().transform((s) => {
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) throw new Error("Invalid Date");
    return d;
  }),
  updatedAt: z.iso.datetime().transform((s) => {
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) throw new Error("Invalid Date");
    return d;
  }),
});

export type CreateRoleDto = __TypedOpenapi.Schemas.CreateRoleDto;
export const CreateRoleDto = z.strictObject({
  name: z.string().min(2).max(100),
  description: z.string().max(500).default(""),
  permissions: z
    .array(PermissionDto)
    .max(100)
    .describe("Only permissions a project role may hold, and only ones you hold yourself"),
});

export type UpdateRoleDto = __TypedOpenapi.Schemas.UpdateRoleDto;
export const UpdateRoleDto = z
  .strictObject({
    name: z.string().min(2).max(100),
    description: z.string().max(500),
    permissions: z.array(PermissionDto).max(100).describe("Replaces the whole permission set"),
  })
  .partial();

export type DocumentStatus = __TypedOpenapi.Schemas.DocumentStatus;
export const DocumentStatus = z.enum(["pending", "review", "rejected", "approved"]);

export type DocumentResponseDto = __TypedOpenapi.Schemas.DocumentResponseDto;
export const DocumentResponseDto = z.strictObject({
  id: z.uuid(),
  projectId: z.uuid(),
  parcelId: z.uuid(),
  ownerId: z.uuid(),
  title: z.string(),
  description: z.string().nullable(),
  status: DocumentStatus,
  fileName: z.string().describe("The name the file had when it was uploaded"),
  mimeType: z.string(),
  sizeBytes: z.number().describe("Size in bytes"),
  rejectionReason: z
    .string()
    .describe("Set when, and only when, the status is `rejected`")
    .nullable()
    .describe("Set when, and only when, the status is `rejected`"),
  reviewedById: z.uuid().describe("Who made the last decision").nullable().describe("Who made the last decision"),
  reviewedAt: z.iso
    .datetime()
    .transform((s) => {
      const d = new Date(s);
      if (Number.isNaN(d.getTime())) throw new Error("Invalid Date");
      return d;
    })
    .nullable(),
  createdById: z.uuid().nullable(),
  createdAt: z.iso.datetime().transform((s) => {
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) throw new Error("Invalid Date");
    return d;
  }),
  updatedAt: z.iso.datetime().transform((s) => {
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) throw new Error("Invalid Date");
    return d;
  }),
});

export type UpdateDocumentDto = __TypedOpenapi.Schemas.UpdateDocumentDto;
export const UpdateDocumentDto = z
  .strictObject({
    title: z.string().max(200),
    description: z
      .record(z.string(), z.unknown())
      .describe("null clears the description")
      .nullable()
      .describe("null clears the description"),
  })
  .partial();

export type RejectDocumentDto = __TypedOpenapi.Schemas.RejectDocumentDto;
export const RejectDocumentDto = z.strictObject({
  reason: z.string().max(2000).describe("Why the document is rejected; the owner sees it"),
});

export type TicketSubject = __TypedOpenapi.Schemas.TicketSubject;
export const TicketSubject = z
  .enum(["TECHNICAL_SUPPORT", "PARCEL_ISSUE", "DOCUMENT_ISSUE", "OTHER"])
  .describe("What the API takes and gives");

export type TicketSubjectResponseDto = __TypedOpenapi.Schemas.TicketSubjectResponseDto;
export const TicketSubjectResponseDto = z.strictObject({
  value: TicketSubject,
  label: z.string().describe("What to show"),
});

export type CreateTicketDto = __TypedOpenapi.Schemas.CreateTicketDto;
export const CreateTicketDto = z.strictObject({
  projectId: z.uuid(),
  parcelId: z.uuid().describe("A parcel of the project in which the caller holds a share"),
  subject: TicketSubject,
  title: z.string().describe("title of ticket"),
  content: z.string().max(5000).describe("What the owner asks: the first message of the ticket"),
  documentIds: z
    .array(z.uuid())
    .max(10)
    .describe(
      "Ids of documents to attach. Each must be for the ticket's parcel and owner, uploaded by you, and not deleted. Upload them first with `POST /parcels/:parcelId/documents`.",
    )
    .optional(),
});

export type TicketStatus = __TypedOpenapi.Schemas.TicketStatus;
export const TicketStatus = z.enum(["OPEN", "IN_PROGRESS", "WAITING_FOR_OWNER", "RESOLVED", "CLOSED"]);

export type TicketAttachmentResponseDto = __TypedOpenapi.Schemas.TicketAttachmentResponseDto;
export const TicketAttachmentResponseDto = z.strictObject({
  documentId: z.uuid(),
  title: z.string(),
  fileName: z.string().describe("The name the file had when it was uploaded"),
  mimeType: z.string(),
  sizeBytes: z.number().describe("Size in bytes"),
  status: DocumentStatus,
});

export type TicketMessageResponseDto = __TypedOpenapi.Schemas.TicketMessageResponseDto;
export const TicketMessageResponseDto = z.strictObject({
  id: z.uuid(),
  ticketId: z.uuid(),
  senderId: z.uuid().describe("The user account that wrote it"),
  fromOwner: z.boolean().describe("Whether the owner of the ticket wrote it (otherwise a staff member did)"),
  content: z.string(),
  attachments: z.array(TicketAttachmentResponseDto).describe("Documents deleted since are not listed"),
  createdAt: z.iso.datetime().transform((s) => {
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) throw new Error("Invalid Date");
    return d;
  }),
});

export type CreateTicketResponseDto = __TypedOpenapi.Schemas.CreateTicketResponseDto;
export const CreateTicketResponseDto = z.strictObject({
  id: z.uuid(),
  projectId: z.uuid(),
  projectName: z.string().nullable(),
  parcelId: z.uuid(),
  parcelName: z.string().nullable(),
  ownerId: z.uuid().describe("The owner record the ticket is for"),
  ownerName: z.string().nullable(),
  trackingCode: z.string().regex(new RegExp("^[0-9]{8}$")),
  subject: TicketSubject,
  title: z.string(),
  status: TicketStatus,
  closedAt: z.iso
    .datetime()
    .transform((s) => {
      const d = new Date(s);
      if (Number.isNaN(d.getTime())) throw new Error("Invalid Date");
      return d;
    })
    .describe("Set when, and only when, the status is `CLOSED`")
    .nullable()
    .describe("Set when, and only when, the status is `CLOSED`"),
  messageCount: z.number().describe("How many messages the conversation has"),
  createdAt: z.iso.datetime().transform((s) => {
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) throw new Error("Invalid Date");
    return d;
  }),
  updatedAt: z.iso
    .datetime()
    .transform((s) => {
      const d = new Date(s);
      if (Number.isNaN(d.getTime())) throw new Error("Invalid Date");
      return d;
    })
    .describe("The last activity: a message or a change of status"),
  firstMessage: TicketMessageResponseDto,
});

export type TicketResponseDto = __TypedOpenapi.Schemas.TicketResponseDto;
export const TicketResponseDto = z.strictObject({
  id: z.uuid(),
  projectId: z.uuid(),
  projectName: z.string().nullable(),
  parcelId: z.uuid(),
  parcelName: z.string().nullable(),
  ownerId: z.uuid().describe("The owner record the ticket is for"),
  ownerName: z.string().nullable(),
  trackingCode: z.string().regex(new RegExp("^[0-9]{8}$")),
  subject: TicketSubject,
  title: z.string(),
  status: TicketStatus,
  closedAt: z.iso
    .datetime()
    .transform((s) => {
      const d = new Date(s);
      if (Number.isNaN(d.getTime())) throw new Error("Invalid Date");
      return d;
    })
    .describe("Set when, and only when, the status is `CLOSED`")
    .nullable()
    .describe("Set when, and only when, the status is `CLOSED`"),
  messageCount: z.number().describe("How many messages the conversation has"),
  createdAt: z.iso.datetime().transform((s) => {
    const d = new Date(s);
    if (Number.isNaN(d.getTime())) throw new Error("Invalid Date");
    return d;
  }),
  updatedAt: z.iso
    .datetime()
    .transform((s) => {
      const d = new Date(s);
      if (Number.isNaN(d.getTime())) throw new Error("Invalid Date");
      return d;
    })
    .describe("The last activity: a message or a change of status"),
});

export type SendTicketMessageDto = __TypedOpenapi.Schemas.SendTicketMessageDto;
export const SendTicketMessageDto = z.strictObject({
  content: z.string().max(5000).describe("The message"),
  documentIds: z
    .array(z.uuid())
    .max(10)
    .describe(
      "Ids of documents to attach. Each must be for the ticket's parcel and owner, uploaded by you, and not deleted. Upload them first with `POST /parcels/:parcelId/documents`.",
    )
    .optional(),
});

export type ChangeTicketStatusDto = __TypedOpenapi.Schemas.ChangeTicketStatusDto;
export const ChangeTicketStatusDto = z.strictObject({ status: TicketStatus });

// </Schemas>

// <Endpoints>
export type post_AuthController_register = __TypedOpenapi.Endpoints.post_AuthController_register;
export const post_AuthController_register = {
  method: z.literal("POST"),
  path: z.literal("/auth/register"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { body: RegisterUserDto },
  responses: {
    202: OtpDispatchResponseDto,
    400: z
      .union([ValidationErrorResponseDto, ErrorResponseDto])
      .refine(
        (data) =>
          [ValidationErrorResponseDto.safeParse(data).success, ErrorResponseDto.safeParse(data).success].filter(Boolean)
            .length === 1,
        { message: "oneOf" },
      ),
    401: ErrorResponseDto,
    403: ErrorResponseDto,
    429: ErrorResponseDto,
  },
};

export type post_AuthController_verifyRegistration = __TypedOpenapi.Endpoints.post_AuthController_verifyRegistration;
export const post_AuthController_verifyRegistration = {
  method: z.literal("POST"),
  path: z.literal("/auth/register/verify"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { body: VerifyRegistrationDto },
  responses: {
    204: z.unknown(),
    400: z
      .union([ValidationErrorResponseDto, ErrorResponseDto])
      .refine(
        (data) =>
          [ValidationErrorResponseDto.safeParse(data).success, ErrorResponseDto.safeParse(data).success].filter(Boolean)
            .length === 1,
        { message: "oneOf" },
      ),
    429: ErrorResponseDto,
  },
};

export type post_AuthController_login = __TypedOpenapi.Endpoints.post_AuthController_login;
export const post_AuthController_login = {
  method: z.literal("POST"),
  path: z.literal("/auth/login"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { body: LoginDto },
  responses: {
    200: SessionResponseDto,
    400: z
      .union([ValidationErrorResponseDto, ErrorResponseDto])
      .refine(
        (data) =>
          [ValidationErrorResponseDto.safeParse(data).success, ErrorResponseDto.safeParse(data).success].filter(Boolean)
            .length === 1,
        { message: "oneOf" },
      ),
    401: ErrorResponseDto,
    403: ErrorResponseDto,
  },
  responseHeaders: { 200: z.strictObject({ "Set-Cookie": z.string() }) },
};

export type post_AuthController_logout = __TypedOpenapi.Endpoints.post_AuthController_logout;
export const post_AuthController_logout = {
  method: z.literal("POST"),
  path: z.literal("/auth/logout"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: z.never(),
  responses: { 204: z.unknown(), 401: ErrorResponseDto, 403: ErrorResponseDto },
};

export type post_AuthController_renew = __TypedOpenapi.Endpoints.post_AuthController_renew;
export const post_AuthController_renew = {
  method: z.literal("POST"),
  path: z.literal("/auth/session/renew"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: z.never(),
  responses: { 200: SessionResponseDto, 401: ErrorResponseDto, 403: ErrorResponseDto },
  responseHeaders: { 200: z.strictObject({ "Set-Cookie": z.string() }) },
};

export type get_AuthController_me = __TypedOpenapi.Endpoints.get_AuthController_me;
export const get_AuthController_me = {
  method: z.literal("GET"),
  path: z.literal("/auth/me"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: z.never(),
  responses: { 200: CurrentUserResponseDto, 401: ErrorResponseDto, 403: ErrorResponseDto },
};

export type post_AuthController_forgotPassword = __TypedOpenapi.Endpoints.post_AuthController_forgotPassword;
export const post_AuthController_forgotPassword = {
  method: z.literal("POST"),
  path: z.literal("/auth/password/forgot"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { body: ForgotPasswordDto },
  responses: {
    202: OtpDispatchResponseDto,
    400: z
      .union([ValidationErrorResponseDto, ErrorResponseDto])
      .refine(
        (data) =>
          [ValidationErrorResponseDto.safeParse(data).success, ErrorResponseDto.safeParse(data).success].filter(Boolean)
            .length === 1,
        { message: "oneOf" },
      ),
    429: ErrorResponseDto,
  },
};

export type post_AuthController_resetPassword = __TypedOpenapi.Endpoints.post_AuthController_resetPassword;
export const post_AuthController_resetPassword = {
  method: z.literal("POST"),
  path: z.literal("/auth/password/reset"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { body: ResetPasswordDto },
  responses: {
    204: z.unknown(),
    400: z
      .union([ValidationErrorResponseDto, ErrorResponseDto])
      .refine(
        (data) =>
          [ValidationErrorResponseDto.safeParse(data).success, ErrorResponseDto.safeParse(data).success].filter(Boolean)
            .length === 1,
        { message: "oneOf" },
      ),
    429: ErrorResponseDto,
  },
};

export type post_OtpLoginController_request = __TypedOpenapi.Endpoints.post_OtpLoginController_request;
export const post_OtpLoginController_request = {
  method: z.literal("POST"),
  path: z.literal("/auth/login/otp/request"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { body: OtpLoginRequestDto },
  responses: {
    202: OtpDispatchResponseDto,
    400: z
      .union([ValidationErrorResponseDto, ErrorResponseDto])
      .refine(
        (data) =>
          [ValidationErrorResponseDto.safeParse(data).success, ErrorResponseDto.safeParse(data).success].filter(Boolean)
            .length === 1,
        { message: "oneOf" },
      ),
    429: ErrorResponseDto,
  },
};

export type post_OtpLoginController_verify = __TypedOpenapi.Endpoints.post_OtpLoginController_verify;
export const post_OtpLoginController_verify = {
  method: z.literal("POST"),
  path: z.literal("/auth/login/otp/verify"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { body: OtpLoginVerifyDto },
  responses: {
    200: SessionResponseDto,
    400: z
      .union([ValidationErrorResponseDto, ErrorResponseDto])
      .refine(
        (data) =>
          [ValidationErrorResponseDto.safeParse(data).success, ErrorResponseDto.safeParse(data).success].filter(Boolean)
            .length === 1,
        { message: "oneOf" },
      ),
    429: ErrorResponseDto,
  },
  responseHeaders: { 200: z.strictObject({ "Set-Cookie": z.string() }) },
};

export type post_LoginMethodsController_determine = __TypedOpenapi.Endpoints.post_LoginMethodsController_determine;
export const post_LoginMethodsController_determine = {
  method: z.literal("POST"),
  path: z.literal("/auth/login/methods"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { body: LoginMethodsRequestDto },
  responses: {
    200: LoginMethodsResponseDto,
    400: z
      .union([ValidationErrorResponseDto, ErrorResponseDto])
      .refine(
        (data) =>
          [ValidationErrorResponseDto.safeParse(data).success, ErrorResponseDto.safeParse(data).success].filter(Boolean)
            .length === 1,
        { message: "oneOf" },
      ),
  },
};

export type put_ActiveProjectController_setActiveProject =
  __TypedOpenapi.Endpoints.put_ActiveProjectController_setActiveProject;
export const put_ActiveProjectController_setActiveProject = {
  method: z.literal("PUT"),
  path: z.literal("/auth/session/project"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { body: SetActiveProjectDto },
  responses: {
    200: ActiveProjectResponseDto,
    400: z
      .union([ValidationErrorResponseDto, ErrorResponseDto])
      .refine(
        (data) =>
          [ValidationErrorResponseDto.safeParse(data).success, ErrorResponseDto.safeParse(data).success].filter(Boolean)
            .length === 1,
        { message: "oneOf" },
      ),
    401: ErrorResponseDto,
    403: ErrorResponseDto,
    404: ErrorResponseDto,
  },
};

export type get_AuditController_list = __TypedOpenapi.Endpoints.get_AuditController_list;
export const get_AuditController_list = {
  method: z.literal("GET"),
  path: z.literal("/audit-logs"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: {
    query: z
      .strictObject({
        page: z.coerce.number().min(1).default(1),
        limit: z.coerce.number().min(1).max(100).default(20),
        projectId: z.uuid(),
        tableName: z.string(),
        recordId: z.string(),
        actorId: z.uuid(),
        action: AuditAction,
        from: z.iso.datetime().transform((s) => {
          const d = new Date(s);
          if (Number.isNaN(d.getTime())) throw new Error("Invalid Date");
          return d;
        }),
        to: z.iso.datetime().transform((s) => {
          const d = new Date(s);
          if (Number.isNaN(d.getTime())) throw new Error("Invalid Date");
          return d;
        }),
      })
      .partial()
      .optional(),
  },
  responses: {
    200: z.strictObject({
      items: z.array(AuditLogResponseDto),
      total: z.number(),
      page: z.number(),
      limit: z.number(),
    }),
  },
};

export type post_ProjectController_create = __TypedOpenapi.Endpoints.post_ProjectController_create;
export const post_ProjectController_create = {
  method: z.literal("POST"),
  path: z.literal("/projects"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { body: CreateProjectDto },
  responses: { 201: ProjectResponseDto },
};

export type get_ProjectController_list = __TypedOpenapi.Endpoints.get_ProjectController_list;
export const get_ProjectController_list = {
  method: z.literal("GET"),
  path: z.literal("/projects"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: {
    query: z
      .strictObject({
        page: z.coerce.number().min(1).default(1),
        limit: z.coerce.number().min(1).max(100).default(20),
        search: z.string(),
      })
      .partial()
      .optional(),
  },
  responses: {
    200: z.strictObject({ items: z.array(ProjectResponseDto), total: z.number(), page: z.number(), limit: z.number() }),
  },
};

export type get_ProjectController_get = __TypedOpenapi.Endpoints.get_ProjectController_get;
export const get_ProjectController_get = {
  method: z.literal("GET"),
  path: z.literal("/projects/{id}"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { path: z.strictObject({ id: z.string() }) },
  responses: { 200: ProjectResponseDto },
};

export type patch_ProjectController_update = __TypedOpenapi.Endpoints.patch_ProjectController_update;
export const patch_ProjectController_update = {
  method: z.literal("PATCH"),
  path: z.literal("/projects/{id}"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { path: z.strictObject({ id: z.string() }), body: UpdateProjectDto },
  responses: { 200: ProjectResponseDto },
};

export type delete_ProjectController_remove = __TypedOpenapi.Endpoints.delete_ProjectController_remove;
export const delete_ProjectController_remove = {
  method: z.literal("DELETE"),
  path: z.literal("/projects/{id}"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { path: z.strictObject({ id: z.string() }) },
  responses: { 204: z.unknown() },
};

export type get_UserRoleAssignmentsController_list = __TypedOpenapi.Endpoints.get_UserRoleAssignmentsController_list;
export const get_UserRoleAssignmentsController_list = {
  method: z.literal("GET"),
  path: z.literal("/project/members"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { query: z.strictObject({ projectId: z.uuid() }).partial().optional() },
  responses: {
    200: z.array(MemberResponseDto),
    400: z
      .union([ValidationErrorResponseDto, ErrorResponseDto])
      .refine(
        (data) =>
          [ValidationErrorResponseDto.safeParse(data).success, ErrorResponseDto.safeParse(data).success].filter(Boolean)
            .length === 1,
        { message: "oneOf" },
      ),
    401: ErrorResponseDto,
    403: ErrorResponseDto,
    404: ErrorResponseDto,
    409: ErrorResponseDto,
  },
};

export type post_UserRoleAssignmentsController_add = __TypedOpenapi.Endpoints.post_UserRoleAssignmentsController_add;
export const post_UserRoleAssignmentsController_add = {
  method: z.literal("POST"),
  path: z.literal("/project/members"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { query: z.strictObject({ projectId: z.uuid() }).partial().optional(), body: AddMemberDto },
  responses: {
    201: MemberResponseDto,
    400: z
      .union([ValidationErrorResponseDto, ErrorResponseDto])
      .refine(
        (data) =>
          [ValidationErrorResponseDto.safeParse(data).success, ErrorResponseDto.safeParse(data).success].filter(Boolean)
            .length === 1,
        { message: "oneOf" },
      ),
    401: ErrorResponseDto,
    403: ErrorResponseDto,
    404: ErrorResponseDto,
    409: ErrorResponseDto,
  },
};

export type get_UserRoleAssignmentsController_listAvailable =
  __TypedOpenapi.Endpoints.get_UserRoleAssignmentsController_listAvailable;
export const get_UserRoleAssignmentsController_listAvailable = {
  method: z.literal("GET"),
  path: z.literal("/project/members/available"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { query: z.strictObject({ projectId: z.uuid() }).partial().optional() },
  responses: {
    200: z.array(ProjectInviteCandidateDto),
    400: z
      .union([ValidationErrorResponseDto, ErrorResponseDto])
      .refine(
        (data) =>
          [ValidationErrorResponseDto.safeParse(data).success, ErrorResponseDto.safeParse(data).success].filter(Boolean)
            .length === 1,
        { message: "oneOf" },
      ),
    401: ErrorResponseDto,
    403: ErrorResponseDto,
    404: ErrorResponseDto,
    409: ErrorResponseDto,
  },
};

export type patch_UserRoleAssignmentsController_changeRole =
  __TypedOpenapi.Endpoints.patch_UserRoleAssignmentsController_changeRole;
export const patch_UserRoleAssignmentsController_changeRole = {
  method: z.literal("PATCH"),
  path: z.literal("/project/members/{userId}"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: {
    query: z.strictObject({ projectId: z.uuid() }).partial().optional(),
    path: z.strictObject({ userId: z.string() }),
    body: UpdateMemberDto,
  },
  responses: {
    200: MemberResponseDto,
    400: z
      .union([ValidationErrorResponseDto, ErrorResponseDto])
      .refine(
        (data) =>
          [ValidationErrorResponseDto.safeParse(data).success, ErrorResponseDto.safeParse(data).success].filter(Boolean)
            .length === 1,
        { message: "oneOf" },
      ),
    401: ErrorResponseDto,
    403: ErrorResponseDto,
    404: ErrorResponseDto,
    409: ErrorResponseDto,
  },
};

export type delete_UserRoleAssignmentsController_remove =
  __TypedOpenapi.Endpoints.delete_UserRoleAssignmentsController_remove;
export const delete_UserRoleAssignmentsController_remove = {
  method: z.literal("DELETE"),
  path: z.literal("/project/members/{userId}"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: {
    query: z.strictObject({ projectId: z.uuid() }).partial().optional(),
    path: z.strictObject({ userId: z.string() }),
  },
  responses: {
    204: z.unknown(),
    400: z
      .union([ValidationErrorResponseDto, ErrorResponseDto])
      .refine(
        (data) =>
          [ValidationErrorResponseDto.safeParse(data).success, ErrorResponseDto.safeParse(data).success].filter(Boolean)
            .length === 1,
        { message: "oneOf" },
      ),
    401: ErrorResponseDto,
    403: ErrorResponseDto,
    404: ErrorResponseDto,
    409: ErrorResponseDto,
  },
};

export type post_BoundaryController_create = __TypedOpenapi.Endpoints.post_BoundaryController_create;
export const post_BoundaryController_create = {
  method: z.literal("POST"),
  path: z.literal("/boundaries"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { body: CreateBoundaryDto },
  responses: { 201: BoundaryResponseDto },
};

export type get_BoundaryController_list = __TypedOpenapi.Endpoints.get_BoundaryController_list;
export const get_BoundaryController_list = {
  method: z.literal("GET"),
  path: z.literal("/boundaries"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: {
    query: z
      .strictObject({
        page: z.coerce.number().min(1).default(1),
        limit: z.coerce.number().min(1).max(100).default(20),
        projectId: z.uuid(),
        search: z.string(),
      })
      .partial()
      .optional(),
  },
  responses: {
    200: z.strictObject({
      items: z.array(BoundaryResponseDto),
      total: z.number(),
      page: z.number(),
      limit: z.number(),
    }),
  },
};

export type get_BoundaryController_getBoundaryTiles = __TypedOpenapi.Endpoints.get_BoundaryController_getBoundaryTiles;
export const get_BoundaryController_getBoundaryTiles = {
  method: z.literal("GET"),
  path: z.literal("/boundaries/{id}/tiles/snapshot"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: {
    query: z
      .strictObject({ zoom: z.coerce.number().min(0).max(19).default(18) })
      .partial()
      .optional(),
    path: z.strictObject({ id: z.uuid() }),
  },
  responses: { 200: BoundarySnapshotResponseDto },
};

export type get_BoundaryController_get = __TypedOpenapi.Endpoints.get_BoundaryController_get;
export const get_BoundaryController_get = {
  method: z.literal("GET"),
  path: z.literal("/boundaries/{id}"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { path: z.strictObject({ id: z.uuid() }) },
  responses: { 200: BoundaryResponseDto },
};

export type patch_BoundaryController_update = __TypedOpenapi.Endpoints.patch_BoundaryController_update;
export const patch_BoundaryController_update = {
  method: z.literal("PATCH"),
  path: z.literal("/boundaries/{id}"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { path: z.strictObject({ id: z.uuid() }), body: UpdateBoundaryDto },
  responses: { 200: BoundaryResponseDto },
};

export type delete_BoundaryController_remove = __TypedOpenapi.Endpoints.delete_BoundaryController_remove;
export const delete_BoundaryController_remove = {
  method: z.literal("DELETE"),
  path: z.literal("/boundaries/{id}"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { path: z.strictObject({ id: z.uuid() }) },
  responses: { 204: z.unknown() },
};

export type get_BoundaryController_getLocation = __TypedOpenapi.Endpoints.get_BoundaryController_getLocation;
export const get_BoundaryController_getLocation = {
  method: z.literal("GET"),
  path: z.literal("/boundaries/{id}/location"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { path: z.strictObject({ id: z.uuid() }) },
  responses: { 200: BoundaryLocationResponseDto },
};

export type get_TilesController_getTile = __TypedOpenapi.Endpoints.get_TilesController_getTile;
export const get_TilesController_getTile = {
  method: z.literal("GET"),
  path: z.literal("/tiles/{z}/{x}/{y}"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { path: z.strictObject({ y: z.coerce.number(), x: z.coerce.number(), z: z.coerce.number() }) },
  responses: { 200: z.unknown(), 404: z.unknown() },
};

export type get_TilesController_getElevationTile = __TypedOpenapi.Endpoints.get_TilesController_getElevationTile;
export const get_TilesController_getElevationTile = {
  method: z.literal("GET"),
  path: z.literal("/tiles/elevation/{z}/{x}/{y}"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { path: z.strictObject({ y: z.coerce.number(), x: z.coerce.number(), z: z.coerce.number() }) },
  responses: { 200: z.unknown(), 404: z.unknown() },
};

export type get_MapController_getFeatures = __TypedOpenapi.Endpoints.get_MapController_getFeatures;
export const get_MapController_getFeatures = {
  method: z.literal("GET"),
  path: z.literal("/map/features"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { query: z.strictObject({ projectId: z.uuid() }) },
  responses: { 200: MapFeaturesResponseDto },
};

export type post_MapController_create = __TypedOpenapi.Endpoints.post_MapController_create;
export const post_MapController_create = {
  method: z.literal("POST"),
  path: z.literal("/map/features"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { body: CreateMapFeatureDto },
  responses: { 201: MapFeatureResponseDto, 409: ErrorResponseDto, 422: ErrorResponseDto },
};

export type patch_MapController_update = __TypedOpenapi.Endpoints.patch_MapController_update;
export const patch_MapController_update = {
  method: z.literal("PATCH"),
  path: z.literal("/map/features/{id}"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { path: z.strictObject({ id: z.string() }), body: UpdateMapFeatureDto },
  responses: { 200: MapFeatureResponseDto, 404: ErrorResponseDto, 409: ErrorResponseDto, 422: ErrorResponseDto },
};

export type delete_MapController_remove = __TypedOpenapi.Endpoints.delete_MapController_remove;
export const delete_MapController_remove = {
  method: z.literal("DELETE"),
  path: z.literal("/map/features/{id}"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { path: z.strictObject({ id: z.string() }) },
  responses: { 204: z.unknown(), 404: ErrorResponseDto, 409: ErrorResponseDto },
};

export type post_RegionController_create = __TypedOpenapi.Endpoints.post_RegionController_create;
export const post_RegionController_create = {
  method: z.literal("POST"),
  path: z.literal("/regions"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { body: CreateRegionDto },
  responses: { 201: RegionResponseDto, 409: ErrorResponseDto },
};

export type get_RegionController_list = __TypedOpenapi.Endpoints.get_RegionController_list;
export const get_RegionController_list = {
  method: z.literal("GET"),
  path: z.literal("/regions"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: {
    query: z
      .strictObject({
        page: z.coerce.number().min(1).default(1),
        limit: z.coerce.number().min(1).max(100).default(20),
        projectId: z.uuid(),
        status: RegionStatus,
        search: z.string(),
      })
      .partial()
      .optional(),
  },
  responses: {
    200: z.strictObject({ items: z.array(RegionResponseDto), total: z.number(), page: z.number(), limit: z.number() }),
  },
};

export type get_RegionController_get = __TypedOpenapi.Endpoints.get_RegionController_get;
export const get_RegionController_get = {
  method: z.literal("GET"),
  path: z.literal("/regions/{id}"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { path: z.strictObject({ id: z.string() }) },
  responses: { 200: RegionResponseDto },
};

export type patch_RegionController_update = __TypedOpenapi.Endpoints.patch_RegionController_update;
export const patch_RegionController_update = {
  method: z.literal("PATCH"),
  path: z.literal("/regions/{id}"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { path: z.strictObject({ id: z.string() }), body: UpdateRegionDto },
  responses: { 200: RegionResponseDto },
};

export type delete_RegionController_remove = __TypedOpenapi.Endpoints.delete_RegionController_remove;
export const delete_RegionController_remove = {
  method: z.literal("DELETE"),
  path: z.literal("/regions/{id}"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { path: z.strictObject({ id: z.string() }) },
  responses: { 204: z.unknown() },
};

export type get_RegionController_getDetail = __TypedOpenapi.Endpoints.get_RegionController_getDetail;
export const get_RegionController_getDetail = {
  method: z.literal("GET"),
  path: z.literal("/regions/{id}/detail"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { path: z.strictObject({ id: z.string() }) },
  responses: { 200: RegionDetailResponseDto },
};

export type get_RegionController_listParcels = __TypedOpenapi.Endpoints.get_RegionController_listParcels;
export const get_RegionController_listParcels = {
  method: z.literal("GET"),
  path: z.literal("/regions/{id}/parcels"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { path: z.strictObject({ id: z.string() }) },
  responses: { 200: z.array(ParcelResponseDto) },
};

export type get_RegionController_listBlocks = __TypedOpenapi.Endpoints.get_RegionController_listBlocks;
export const get_RegionController_listBlocks = {
  method: z.literal("GET"),
  path: z.literal("/regions/{id}/blocks"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { path: z.strictObject({ id: z.string() }) },
  responses: { 200: z.array(BlockResponseDto) },
};

export type post_BlockController_create = __TypedOpenapi.Endpoints.post_BlockController_create;
export const post_BlockController_create = {
  method: z.literal("POST"),
  path: z.literal("/blocks"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { body: CreateBlockDto },
  responses: { 201: BlockResponseDto, 409: ErrorResponseDto },
};

export type get_BlockController_list = __TypedOpenapi.Endpoints.get_BlockController_list;
export const get_BlockController_list = {
  method: z.literal("GET"),
  path: z.literal("/blocks"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: {
    query: z
      .strictObject({
        page: z.coerce.number().min(1).default(1),
        limit: z.coerce.number().min(1).max(100).default(20),
        projectId: z.uuid(),
        regionId: z.uuid(),
        status: BlockStatus,
        search: z.string(),
      })
      .partial()
      .optional(),
  },
  responses: {
    200: z.strictObject({ items: z.array(BlockResponseDto), total: z.number(), page: z.number(), limit: z.number() }),
  },
};

export type get_BlockController_get = __TypedOpenapi.Endpoints.get_BlockController_get;
export const get_BlockController_get = {
  method: z.literal("GET"),
  path: z.literal("/blocks/{id}"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { path: z.strictObject({ id: z.string() }) },
  responses: { 200: BlockResponseDto },
};

export type patch_BlockController_update = __TypedOpenapi.Endpoints.patch_BlockController_update;
export const patch_BlockController_update = {
  method: z.literal("PATCH"),
  path: z.literal("/blocks/{id}"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { path: z.strictObject({ id: z.string() }), body: UpdateBlockDto },
  responses: { 200: BlockResponseDto },
};

export type delete_BlockController_remove = __TypedOpenapi.Endpoints.delete_BlockController_remove;
export const delete_BlockController_remove = {
  method: z.literal("DELETE"),
  path: z.literal("/blocks/{id}"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { path: z.strictObject({ id: z.string() }) },
  responses: { 204: z.unknown() },
};

export type get_BlockController_getDetail = __TypedOpenapi.Endpoints.get_BlockController_getDetail;
export const get_BlockController_getDetail = {
  method: z.literal("GET"),
  path: z.literal("/blocks/{id}/detail"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { path: z.strictObject({ id: z.string() }) },
  responses: { 200: BlockDetailResponseDto },
};

export type get_BlockController_listParcels = __TypedOpenapi.Endpoints.get_BlockController_listParcels;
export const get_BlockController_listParcels = {
  method: z.literal("GET"),
  path: z.literal("/blocks/{id}/parcels"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { path: z.strictObject({ id: z.string() }) },
  responses: { 200: z.array(ParcelResponseDto) },
};

export type post_ParcelController_create = __TypedOpenapi.Endpoints.post_ParcelController_create;
export const post_ParcelController_create = {
  method: z.literal("POST"),
  path: z.literal("/parcels"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { body: CreateParcelDto },
  responses: { 201: ParcelResponseDto, 409: ErrorResponseDto },
};

export type get_ParcelController_list = __TypedOpenapi.Endpoints.get_ParcelController_list;
export const get_ParcelController_list = {
  method: z.literal("GET"),
  path: z.literal("/parcels"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: {
    query: z
      .strictObject({
        page: z.coerce.number().min(1).default(1),
        limit: z.coerce.number().min(1).max(100).default(20),
        projectId: z.uuid(),
        regionId: z.uuid(),
        blockId: z.uuid(),
        status: ParcelStatus,
        search: z.string(),
      })
      .partial()
      .optional(),
  },
  responses: {
    200: z.strictObject({ items: z.array(ParcelResponseDto), total: z.number(), page: z.number(), limit: z.number() }),
  },
};

export type get_ParcelController_get = __TypedOpenapi.Endpoints.get_ParcelController_get;
export const get_ParcelController_get = {
  method: z.literal("GET"),
  path: z.literal("/parcels/{id}"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { path: z.strictObject({ id: z.string() }) },
  responses: { 200: ParcelResponseDto },
};

export type patch_ParcelController_update = __TypedOpenapi.Endpoints.patch_ParcelController_update;
export const patch_ParcelController_update = {
  method: z.literal("PATCH"),
  path: z.literal("/parcels/{id}"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { path: z.strictObject({ id: z.string() }), body: UpdateParcelDto },
  responses: { 200: ParcelResponseDto },
};

export type delete_ParcelController_remove = __TypedOpenapi.Endpoints.delete_ParcelController_remove;
export const delete_ParcelController_remove = {
  method: z.literal("DELETE"),
  path: z.literal("/parcels/{id}"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { path: z.strictObject({ id: z.string() }) },
  responses: { 204: z.unknown() },
};

export type get_ParcelController_getDetail = __TypedOpenapi.Endpoints.get_ParcelController_getDetail;
export const get_ParcelController_getDetail = {
  method: z.literal("GET"),
  path: z.literal("/parcels/{id}/detail"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { path: z.strictObject({ id: z.string() }) },
  responses: { 200: ParcelDetailResponseDto },
};

export type get_ParcelController_listOwners = __TypedOpenapi.Endpoints.get_ParcelController_listOwners;
export const get_ParcelController_listOwners = {
  method: z.literal("GET"),
  path: z.literal("/parcels/{id}/owners"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { path: z.strictObject({ id: z.string() }) },
  responses: { 200: z.array(OwnershipWithOwnerResponseDto) },
};

export type post_ParcelController_assignOwner = __TypedOpenapi.Endpoints.post_ParcelController_assignOwner;
export const post_ParcelController_assignOwner = {
  method: z.literal("POST"),
  path: z.literal("/parcels/{id}/owners"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { path: z.strictObject({ id: z.string() }), body: AssignOwnerDto },
  responses: { 201: OwnershipResponseDto },
};

export type patch_ParcelController_updateOwnership = __TypedOpenapi.Endpoints.patch_ParcelController_updateOwnership;
export const patch_ParcelController_updateOwnership = {
  method: z.literal("PATCH"),
  path: z.literal("/parcels/{id}/owners/{ownerId}"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { path: z.strictObject({ id: z.string(), ownerId: z.string() }), body: UpdateOwnershipDto },
  responses: { 200: OwnershipResponseDto },
};

export type delete_ParcelController_removeOwner = __TypedOpenapi.Endpoints.delete_ParcelController_removeOwner;
export const delete_ParcelController_removeOwner = {
  method: z.literal("DELETE"),
  path: z.literal("/parcels/{id}/owners/{ownerId}"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { path: z.strictObject({ id: z.string(), ownerId: z.string() }) },
  responses: { 204: z.unknown() },
};

export type post_OwnerController_create = __TypedOpenapi.Endpoints.post_OwnerController_create;
export const post_OwnerController_create = {
  method: z.literal("POST"),
  path: z.literal("/owners"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { body: CreateOwnerDto },
  responses: { 201: OwnerResponseDto, 409: ErrorResponseDto },
};

export type get_OwnerController_list = __TypedOpenapi.Endpoints.get_OwnerController_list;
export const get_OwnerController_list = {
  method: z.literal("GET"),
  path: z.literal("/owners"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: {
    query: z
      .strictObject({
        page: z.coerce.number().min(1).default(1),
        limit: z.coerce.number().min(1).max(100).default(20),
        projectId: z.uuid(),
        search: z.string(),
      })
      .partial()
      .optional(),
  },
  responses: {
    200: z.strictObject({ items: z.array(OwnerResponseDto), total: z.number(), page: z.number(), limit: z.number() }),
  },
};

export type get_OwnerController_get = __TypedOpenapi.Endpoints.get_OwnerController_get;
export const get_OwnerController_get = {
  method: z.literal("GET"),
  path: z.literal("/owners/{id}"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { path: z.strictObject({ id: z.string() }) },
  responses: { 200: OwnerResponseDto },
};

export type patch_OwnerController_update = __TypedOpenapi.Endpoints.patch_OwnerController_update;
export const patch_OwnerController_update = {
  method: z.literal("PATCH"),
  path: z.literal("/owners/{id}"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { path: z.strictObject({ id: z.string() }), body: UpdateOwnerDto },
  responses: { 200: OwnerResponseDto },
};

export type delete_OwnerController_remove = __TypedOpenapi.Endpoints.delete_OwnerController_remove;
export const delete_OwnerController_remove = {
  method: z.literal("DELETE"),
  path: z.literal("/owners/{id}"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { path: z.strictObject({ id: z.string() }) },
  responses: { 204: z.unknown() },
};

export type get_OwnerController_listParcels = __TypedOpenapi.Endpoints.get_OwnerController_listParcels;
export const get_OwnerController_listParcels = {
  method: z.literal("GET"),
  path: z.literal("/owners/{id}/parcels"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { path: z.strictObject({ id: z.string() }) },
  responses: { 200: z.array(OwnershipWithParcelResponseDto) },
};

export type get_UsersController_list = __TypedOpenapi.Endpoints.get_UsersController_list;
export const get_UsersController_list = {
  method: z.literal("GET"),
  path: z.literal("/users"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: {
    query: z
      .strictObject({
        page: z.coerce.number().min(1).default(1),
        limit: z.coerce.number().min(1).max(100).default(20),
        search: z.string().max(64),
      })
      .partial()
      .optional(),
  },
  responses: {
    200: z.strictObject({ items: z.array(UserResponseDto), total: z.number(), page: z.number(), limit: z.number() }),
    400: z
      .union([ValidationErrorResponseDto, ErrorResponseDto])
      .refine(
        (data) =>
          [ValidationErrorResponseDto.safeParse(data).success, ErrorResponseDto.safeParse(data).success].filter(Boolean)
            .length === 1,
        { message: "oneOf" },
      ),
    401: ErrorResponseDto,
    403: ErrorResponseDto,
  },
};

export type get_UsersController_get = __TypedOpenapi.Endpoints.get_UsersController_get;
export const get_UsersController_get = {
  method: z.literal("GET"),
  path: z.literal("/users/{id}"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { path: z.strictObject({ id: z.string() }) },
  responses: {
    200: UserResponseDto,
    400: z
      .union([ValidationErrorResponseDto, ErrorResponseDto])
      .refine(
        (data) =>
          [ValidationErrorResponseDto.safeParse(data).success, ErrorResponseDto.safeParse(data).success].filter(Boolean)
            .length === 1,
        { message: "oneOf" },
      ),
    401: ErrorResponseDto,
    403: ErrorResponseDto,
    404: ErrorResponseDto,
  },
};

export type patch_UsersController_update = __TypedOpenapi.Endpoints.patch_UsersController_update;
export const patch_UsersController_update = {
  method: z.literal("PATCH"),
  path: z.literal("/users/{id}"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { path: z.strictObject({ id: z.string() }), body: UpdateUserDto },
  responses: {
    200: UserResponseDto,
    400: z
      .union([ValidationErrorResponseDto, ErrorResponseDto])
      .refine(
        (data) =>
          [ValidationErrorResponseDto.safeParse(data).success, ErrorResponseDto.safeParse(data).success].filter(Boolean)
            .length === 1,
        { message: "oneOf" },
      ),
    401: ErrorResponseDto,
    403: ErrorResponseDto,
    404: ErrorResponseDto,
    409: ErrorResponseDto,
  },
};

export type patch_UsersController_updateProfile = __TypedOpenapi.Endpoints.patch_UsersController_updateProfile;
export const patch_UsersController_updateProfile = {
  method: z.literal("PATCH"),
  path: z.literal("/users/{id}/profile"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { path: z.strictObject({ id: z.string() }), body: UpdateUserProfileDto },
  responses: {
    200: UpdateUserProfileResponseDto,
    400: z
      .union([ValidationErrorResponseDto, ErrorResponseDto])
      .refine(
        (data) =>
          [ValidationErrorResponseDto.safeParse(data).success, ErrorResponseDto.safeParse(data).success].filter(Boolean)
            .length === 1,
        { message: "oneOf" },
      ),
    401: ErrorResponseDto,
    403: ErrorResponseDto,
    404: ErrorResponseDto,
    409: ErrorResponseDto,
    429: ErrorResponseDto,
  },
};

export type post_UsersController_confirmPhone = __TypedOpenapi.Endpoints.post_UsersController_confirmPhone;
export const post_UsersController_confirmPhone = {
  method: z.literal("POST"),
  path: z.literal("/users/{id}/phone/confirm"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { path: z.strictObject({ id: z.string() }), body: ConfirmPhoneChangeDto },
  responses: {
    200: UserResponseDto,
    400: z
      .union([ValidationErrorResponseDto, ErrorResponseDto])
      .refine(
        (data) =>
          [ValidationErrorResponseDto.safeParse(data).success, ErrorResponseDto.safeParse(data).success].filter(Boolean)
            .length === 1,
        { message: "oneOf" },
      ),
    401: ErrorResponseDto,
    403: ErrorResponseDto,
    404: ErrorResponseDto,
    409: ErrorResponseDto,
    429: ErrorResponseDto,
  },
};

export type post_UsersController_confirmSecondaryPhone =
  __TypedOpenapi.Endpoints.post_UsersController_confirmSecondaryPhone;
export const post_UsersController_confirmSecondaryPhone = {
  method: z.literal("POST"),
  path: z.literal("/users/{id}/secondary-phone/confirm"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { path: z.strictObject({ id: z.string() }), body: ConfirmPhoneChangeDto },
  responses: {
    200: UserResponseDto,
    400: z
      .union([ValidationErrorResponseDto, ErrorResponseDto])
      .refine(
        (data) =>
          [ValidationErrorResponseDto.safeParse(data).success, ErrorResponseDto.safeParse(data).success].filter(Boolean)
            .length === 1,
        { message: "oneOf" },
      ),
    401: ErrorResponseDto,
    403: ErrorResponseDto,
    404: ErrorResponseDto,
    409: ErrorResponseDto,
    429: ErrorResponseDto,
  },
};

export type get_PermissionsController_list = __TypedOpenapi.Endpoints.get_PermissionsController_list;
export const get_PermissionsController_list = {
  method: z.literal("GET"),
  path: z.literal("/permissions"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: z.never(),
  responses: { 200: z.array(PermissionDefinitionResponseDto), 401: ErrorResponseDto, 403: ErrorResponseDto },
};

export type get_ProjectRolesController_list = __TypedOpenapi.Endpoints.get_ProjectRolesController_list;
export const get_ProjectRolesController_list = {
  method: z.literal("GET"),
  path: z.literal("/project/roles"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { query: z.strictObject({ projectId: z.uuid() }).partial().optional() },
  responses: {
    200: z.array(RoleResponseDto),
    400: z
      .union([ValidationErrorResponseDto, ErrorResponseDto])
      .refine(
        (data) =>
          [ValidationErrorResponseDto.safeParse(data).success, ErrorResponseDto.safeParse(data).success].filter(Boolean)
            .length === 1,
        { message: "oneOf" },
      ),
    401: ErrorResponseDto,
    403: ErrorResponseDto,
    404: ErrorResponseDto,
    409: ErrorResponseDto,
  },
};

export type post_ProjectRolesController_create = __TypedOpenapi.Endpoints.post_ProjectRolesController_create;
export const post_ProjectRolesController_create = {
  method: z.literal("POST"),
  path: z.literal("/project/roles"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { query: z.strictObject({ projectId: z.uuid() }).partial().optional(), body: CreateRoleDto },
  responses: {
    201: RoleResponseDto,
    400: z
      .union([ValidationErrorResponseDto, ErrorResponseDto])
      .refine(
        (data) =>
          [ValidationErrorResponseDto.safeParse(data).success, ErrorResponseDto.safeParse(data).success].filter(Boolean)
            .length === 1,
        { message: "oneOf" },
      ),
    401: ErrorResponseDto,
    403: ErrorResponseDto,
    404: ErrorResponseDto,
    409: ErrorResponseDto,
    422: ErrorResponseDto,
  },
};

export type get_ProjectRolesController_get = __TypedOpenapi.Endpoints.get_ProjectRolesController_get;
export const get_ProjectRolesController_get = {
  method: z.literal("GET"),
  path: z.literal("/project/roles/{roleId}"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: {
    query: z.strictObject({ projectId: z.uuid() }).partial().optional(),
    path: z.strictObject({ roleId: z.string() }),
  },
  responses: {
    200: RoleResponseDto,
    400: z
      .union([ValidationErrorResponseDto, ErrorResponseDto])
      .refine(
        (data) =>
          [ValidationErrorResponseDto.safeParse(data).success, ErrorResponseDto.safeParse(data).success].filter(Boolean)
            .length === 1,
        { message: "oneOf" },
      ),
    401: ErrorResponseDto,
    403: ErrorResponseDto,
    404: ErrorResponseDto,
    409: ErrorResponseDto,
  },
};

export type patch_ProjectRolesController_update = __TypedOpenapi.Endpoints.patch_ProjectRolesController_update;
export const patch_ProjectRolesController_update = {
  method: z.literal("PATCH"),
  path: z.literal("/project/roles/{roleId}"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: {
    query: z.strictObject({ projectId: z.uuid() }).partial().optional(),
    path: z.strictObject({ roleId: z.string() }),
    body: UpdateRoleDto,
  },
  responses: {
    200: RoleResponseDto,
    400: z
      .union([ValidationErrorResponseDto, ErrorResponseDto])
      .refine(
        (data) =>
          [ValidationErrorResponseDto.safeParse(data).success, ErrorResponseDto.safeParse(data).success].filter(Boolean)
            .length === 1,
        { message: "oneOf" },
      ),
    401: ErrorResponseDto,
    403: ErrorResponseDto,
    404: ErrorResponseDto,
    409: ErrorResponseDto,
    422: ErrorResponseDto,
  },
};

export type delete_ProjectRolesController_remove = __TypedOpenapi.Endpoints.delete_ProjectRolesController_remove;
export const delete_ProjectRolesController_remove = {
  method: z.literal("DELETE"),
  path: z.literal("/project/roles/{roleId}"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: {
    query: z.strictObject({ projectId: z.uuid() }).partial().optional(),
    path: z.strictObject({ roleId: z.string() }),
  },
  responses: {
    204: z.unknown(),
    400: z
      .union([ValidationErrorResponseDto, ErrorResponseDto])
      .refine(
        (data) =>
          [ValidationErrorResponseDto.safeParse(data).success, ErrorResponseDto.safeParse(data).success].filter(Boolean)
            .length === 1,
        { message: "oneOf" },
      ),
    401: ErrorResponseDto,
    403: ErrorResponseDto,
    404: ErrorResponseDto,
    409: ErrorResponseDto,
  },
};

export type get_SystemRolesController_list = __TypedOpenapi.Endpoints.get_SystemRolesController_list;
export const get_SystemRolesController_list = {
  method: z.literal("GET"),
  path: z.literal("/roles/system"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: z.never(),
  responses: { 200: z.array(RoleResponseDto), 401: ErrorResponseDto, 403: ErrorResponseDto },
};

export type post_DocumentController_create = __TypedOpenapi.Endpoints.post_DocumentController_create;
export const post_DocumentController_create = {
  method: z.literal("POST"),
  path: z.literal("/parcels/{parcelId}/documents"),
  requestFormat: z.literal("form-data"),
  responseFormat: z.literal("json"),
  parameters: {
    path: z.strictObject({ parcelId: z.string() }),
    body: z.strictObject({
      file: z.custom<Blob>((v) => typeof Blob !== "undefined" && v instanceof Blob),
      title: z.string().max(200),
      description: z.string().max(2000).optional(),
      ownerId: z.uuid().optional(),
    }),
  },
  responses: { 201: DocumentResponseDto, 404: ErrorResponseDto, 422: ErrorResponseDto },
};

export type get_DocumentController_list = __TypedOpenapi.Endpoints.get_DocumentController_list;
export const get_DocumentController_list = {
  method: z.literal("GET"),
  path: z.literal("/documents"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: {
    query: z
      .strictObject({
        page: z.coerce.number().min(1).default(1),
        limit: z.coerce.number().min(1).max(100).default(20),
        projectId: z.uuid(),
        parcelId: z.uuid(),
        ownerId: z.uuid(),
        status: DocumentStatus,
        search: z.string(),
      })
      .partial()
      .optional(),
  },
  responses: {
    200: z.strictObject({
      items: z.array(DocumentResponseDto),
      total: z.number(),
      page: z.number(),
      limit: z.number(),
    }),
  },
};

export type get_DocumentController_get = __TypedOpenapi.Endpoints.get_DocumentController_get;
export const get_DocumentController_get = {
  method: z.literal("GET"),
  path: z.literal("/documents/{id}"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { path: z.strictObject({ id: z.string() }) },
  responses: { 200: DocumentResponseDto, 404: ErrorResponseDto },
};

export type patch_DocumentController_update = __TypedOpenapi.Endpoints.patch_DocumentController_update;
export const patch_DocumentController_update = {
  method: z.literal("PATCH"),
  path: z.literal("/documents/{id}"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { path: z.strictObject({ id: z.string() }), body: UpdateDocumentDto },
  responses: { 200: DocumentResponseDto, 404: ErrorResponseDto },
};

export type delete_DocumentController_remove = __TypedOpenapi.Endpoints.delete_DocumentController_remove;
export const delete_DocumentController_remove = {
  method: z.literal("DELETE"),
  path: z.literal("/documents/{id}"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { path: z.strictObject({ id: z.string() }) },
  responses: { 204: z.unknown(), 404: ErrorResponseDto },
};

export type get_DocumentController_download = __TypedOpenapi.Endpoints.get_DocumentController_download;
export const get_DocumentController_download = {
  method: z.literal("GET"),
  path: z.literal("/documents/{id}/file"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { path: z.strictObject({ id: z.string() }) },
  responses: { 200: z.unknown(), 404: z.unknown() },
};

export type post_DocumentController_review = __TypedOpenapi.Endpoints.post_DocumentController_review;
export const post_DocumentController_review = {
  method: z.literal("POST"),
  path: z.literal("/documents/{id}/review"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { path: z.strictObject({ id: z.string() }) },
  responses: { 200: DocumentResponseDto, 409: ErrorResponseDto },
};

export type post_DocumentController_approve = __TypedOpenapi.Endpoints.post_DocumentController_approve;
export const post_DocumentController_approve = {
  method: z.literal("POST"),
  path: z.literal("/documents/{id}/approve"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { path: z.strictObject({ id: z.string() }) },
  responses: { 200: DocumentResponseDto, 409: ErrorResponseDto },
};

export type post_DocumentController_reject = __TypedOpenapi.Endpoints.post_DocumentController_reject;
export const post_DocumentController_reject = {
  method: z.literal("POST"),
  path: z.literal("/documents/{id}/reject"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { path: z.strictObject({ id: z.string() }), body: RejectDocumentDto },
  responses: { 200: DocumentResponseDto, 409: ErrorResponseDto },
};

export type get_TicketController_subjects = __TypedOpenapi.Endpoints.get_TicketController_subjects;
export const get_TicketController_subjects = {
  method: z.literal("GET"),
  path: z.literal("/tickets/subjects"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: z.never(),
  responses: { 200: z.array(TicketSubjectResponseDto) },
};

export type post_TicketController_create = __TypedOpenapi.Endpoints.post_TicketController_create;
export const post_TicketController_create = {
  method: z.literal("POST"),
  path: z.literal("/tickets"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { body: CreateTicketDto },
  responses: { 201: CreateTicketResponseDto, 403: ErrorResponseDto, 404: ErrorResponseDto, 422: ErrorResponseDto },
};

export type get_TicketController_list = __TypedOpenapi.Endpoints.get_TicketController_list;
export const get_TicketController_list = {
  method: z.literal("GET"),
  path: z.literal("/tickets"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: {
    query: z
      .strictObject({
        page: z.coerce.number().min(1).default(1),
        limit: z.coerce.number().min(1).max(100).default(20),
        projectId: z.uuid(),
        parcelId: z.uuid(),
        status: TicketStatus,
        subject: TicketSubject,
        title: z.string(),
        mine: z
          .union([z.boolean(), z.string(), z.number()])
          .transform((x) => x === true || x === "true" || x === 1 || x === "1"),
      })
      .partial()
      .optional(),
  },
  responses: {
    200: z.strictObject({ items: z.array(TicketResponseDto), total: z.number(), page: z.number(), limit: z.number() }),
  },
};

export type get_TicketController_get = __TypedOpenapi.Endpoints.get_TicketController_get;
export const get_TicketController_get = {
  method: z.literal("GET"),
  path: z.literal("/tickets/{id}"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { path: z.strictObject({ id: z.string() }) },
  responses: { 200: TicketResponseDto, 404: ErrorResponseDto },
};

export type get_TicketController_messages = __TypedOpenapi.Endpoints.get_TicketController_messages;
export const get_TicketController_messages = {
  method: z.literal("GET"),
  path: z.literal("/tickets/{id}/messages"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: {
    query: z
      .strictObject({ page: z.coerce.number().min(1).default(1), limit: z.coerce.number().min(1).max(100).default(20) })
      .partial()
      .optional(),
    path: z.strictObject({ id: z.string() }),
  },
  responses: {
    200: z.strictObject({
      items: z.array(TicketMessageResponseDto),
      total: z.number(),
      page: z.number(),
      limit: z.number(),
    }),
    404: ErrorResponseDto,
  },
};

export type post_TicketController_send = __TypedOpenapi.Endpoints.post_TicketController_send;
export const post_TicketController_send = {
  method: z.literal("POST"),
  path: z.literal("/tickets/{id}/messages"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { path: z.strictObject({ id: z.string() }), body: SendTicketMessageDto },
  responses: { 201: TicketMessageResponseDto, 404: ErrorResponseDto, 409: ErrorResponseDto, 422: ErrorResponseDto },
};

export type patch_TicketController_changeStatus = __TypedOpenapi.Endpoints.patch_TicketController_changeStatus;
export const patch_TicketController_changeStatus = {
  method: z.literal("PATCH"),
  path: z.literal("/tickets/{id}/status"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { path: z.strictObject({ id: z.string() }), body: ChangeTicketStatusDto },
  responses: { 200: TicketResponseDto, 403: ErrorResponseDto, 404: ErrorResponseDto, 409: ErrorResponseDto },
};

export type post_TicketController_close = __TypedOpenapi.Endpoints.post_TicketController_close;
export const post_TicketController_close = {
  method: z.literal("POST"),
  path: z.literal("/tickets/{id}/close"),
  requestFormat: z.literal("json"),
  responseFormat: z.literal("json"),
  parameters: { path: z.strictObject({ id: z.string() }) },
  responses: { 200: TicketResponseDto, 403: ErrorResponseDto, 404: ErrorResponseDto, 409: ErrorResponseDto },
};

// </Endpoints>

// <EndpointByMethod>
export const EndpointByMethod = {
  post: {
    "/auth/register": post_AuthController_register,
    "/auth/register/verify": post_AuthController_verifyRegistration,
    "/auth/login": post_AuthController_login,
    "/auth/logout": post_AuthController_logout,
    "/auth/session/renew": post_AuthController_renew,
    "/auth/password/forgot": post_AuthController_forgotPassword,
    "/auth/password/reset": post_AuthController_resetPassword,
    "/auth/login/otp/request": post_OtpLoginController_request,
    "/auth/login/otp/verify": post_OtpLoginController_verify,
    "/auth/login/methods": post_LoginMethodsController_determine,
    "/projects": post_ProjectController_create,
    "/project/members": post_UserRoleAssignmentsController_add,
    "/boundaries": post_BoundaryController_create,
    "/map/features": post_MapController_create,
    "/regions": post_RegionController_create,
    "/blocks": post_BlockController_create,
    "/parcels": post_ParcelController_create,
    "/parcels/{id}/owners": post_ParcelController_assignOwner,
    "/owners": post_OwnerController_create,
    "/users/{id}/phone/confirm": post_UsersController_confirmPhone,
    "/users/{id}/secondary-phone/confirm": post_UsersController_confirmSecondaryPhone,
    "/project/roles": post_ProjectRolesController_create,
    "/parcels/{parcelId}/documents": post_DocumentController_create,
    "/documents/{id}/review": post_DocumentController_review,
    "/documents/{id}/approve": post_DocumentController_approve,
    "/documents/{id}/reject": post_DocumentController_reject,
    "/tickets": post_TicketController_create,
    "/tickets/{id}/messages": post_TicketController_send,
    "/tickets/{id}/close": post_TicketController_close,
  },
  get: {
    "/auth/me": get_AuthController_me,
    "/audit-logs": get_AuditController_list,
    "/projects": get_ProjectController_list,
    "/projects/{id}": get_ProjectController_get,
    "/project/members": get_UserRoleAssignmentsController_list,
    "/project/members/available": get_UserRoleAssignmentsController_listAvailable,
    "/boundaries": get_BoundaryController_list,
    "/boundaries/{id}/tiles/snapshot": get_BoundaryController_getBoundaryTiles,
    "/boundaries/{id}": get_BoundaryController_get,
    "/boundaries/{id}/location": get_BoundaryController_getLocation,
    "/tiles/{z}/{x}/{y}": get_TilesController_getTile,
    "/tiles/elevation/{z}/{x}/{y}": get_TilesController_getElevationTile,
    "/map/features": get_MapController_getFeatures,
    "/regions": get_RegionController_list,
    "/regions/{id}": get_RegionController_get,
    "/regions/{id}/detail": get_RegionController_getDetail,
    "/regions/{id}/parcels": get_RegionController_listParcels,
    "/regions/{id}/blocks": get_RegionController_listBlocks,
    "/blocks": get_BlockController_list,
    "/blocks/{id}": get_BlockController_get,
    "/blocks/{id}/detail": get_BlockController_getDetail,
    "/blocks/{id}/parcels": get_BlockController_listParcels,
    "/parcels": get_ParcelController_list,
    "/parcels/{id}": get_ParcelController_get,
    "/parcels/{id}/detail": get_ParcelController_getDetail,
    "/parcels/{id}/owners": get_ParcelController_listOwners,
    "/owners": get_OwnerController_list,
    "/owners/{id}": get_OwnerController_get,
    "/owners/{id}/parcels": get_OwnerController_listParcels,
    "/users": get_UsersController_list,
    "/users/{id}": get_UsersController_get,
    "/permissions": get_PermissionsController_list,
    "/project/roles": get_ProjectRolesController_list,
    "/project/roles/{roleId}": get_ProjectRolesController_get,
    "/roles/system": get_SystemRolesController_list,
    "/documents": get_DocumentController_list,
    "/documents/{id}": get_DocumentController_get,
    "/documents/{id}/file": get_DocumentController_download,
    "/tickets/subjects": get_TicketController_subjects,
    "/tickets": get_TicketController_list,
    "/tickets/{id}": get_TicketController_get,
    "/tickets/{id}/messages": get_TicketController_messages,
  },
  put: {
    "/auth/session/project": put_ActiveProjectController_setActiveProject,
  },
  patch: {
    "/projects/{id}": patch_ProjectController_update,
    "/project/members/{userId}": patch_UserRoleAssignmentsController_changeRole,
    "/boundaries/{id}": patch_BoundaryController_update,
    "/map/features/{id}": patch_MapController_update,
    "/regions/{id}": patch_RegionController_update,
    "/blocks/{id}": patch_BlockController_update,
    "/parcels/{id}": patch_ParcelController_update,
    "/parcels/{id}/owners/{ownerId}": patch_ParcelController_updateOwnership,
    "/owners/{id}": patch_OwnerController_update,
    "/users/{id}": patch_UsersController_update,
    "/users/{id}/profile": patch_UsersController_updateProfile,
    "/project/roles/{roleId}": patch_ProjectRolesController_update,
    "/documents/{id}": patch_DocumentController_update,
    "/tickets/{id}/status": patch_TicketController_changeStatus,
  },
  delete: {
    "/projects/{id}": delete_ProjectController_remove,
    "/project/members/{userId}": delete_UserRoleAssignmentsController_remove,
    "/boundaries/{id}": delete_BoundaryController_remove,
    "/map/features/{id}": delete_MapController_remove,
    "/regions/{id}": delete_RegionController_remove,
    "/blocks/{id}": delete_BlockController_remove,
    "/parcels/{id}": delete_ParcelController_remove,
    "/parcels/{id}/owners/{ownerId}": delete_ParcelController_removeOwner,
    "/owners/{id}": delete_OwnerController_remove,
    "/project/roles/{roleId}": delete_ProjectRolesController_remove,
    "/documents/{id}": delete_DocumentController_remove,
  },
} satisfies {
  [M in keyof __TypedOpenapi.EndpointByMethod]: { [P in keyof __TypedOpenapi.EndpointByMethod[M]]: unknown };
};
export type EndpointByMethod = __TypedOpenapi.EndpointByMethod;
// </EndpointByMethod>

// <EndpointByMethod.Shorthands>
export type PostEndpoints = EndpointByMethod["post"];
export type GetEndpoints = EndpointByMethod["get"];
export type PutEndpoints = EndpointByMethod["put"];
export type PatchEndpoints = EndpointByMethod["patch"];
export type DeleteEndpoints = EndpointByMethod["delete"];
// </EndpointByMethod.Shorthands>

// <ApiClientTypes>
export type EndpointParameters = {
  body?: unknown;
  query?: unknown;
  header?: unknown;
  path?: unknown;
  cookie?: unknown;
};

export type MutationMethod = "post" | "put" | "patch" | "delete";
export type Method = "get" | "head" | "options" | "trace" | MutationMethod;

export type RequestFormat = "json" | "form-data" | "form-url" | "binary" | "text";
export type ResponseFormat = "json" | "sse";
export type SecurityRequirements = readonly (readonly string[])[];

// <EndpointRequestFormats>
/** Non-json request body encodings; missing entries default to `"json"`. */
export const endpointRequestFormats = {
  post: {
    "/parcels/{parcelId}/documents": "form-data",
  },
} as Partial<{ [M in keyof EndpointByMethod]: Partial<{ [P in keyof EndpointByMethod[M]]: RequestFormat }> }>;
// </EndpointRequestFormats>

// <EndpointParameterStyles>
export type ParameterSerialization = { style: string; explode: boolean; allowReserved: boolean };
export type EndpointParameterStyles = Partial<
  Record<"query" | "path" | "header" | "cookie", Record<string, ParameterSerialization>>
>;
/** OpenAPI parameter styles used by the built-in encoders. */
export const endpointParameterStyles = {
  get: {
    "/audit-logs": {
      query: {
        page: { style: "form", explode: true, allowReserved: false },
        limit: { style: "form", explode: true, allowReserved: false },
        projectId: { style: "form", explode: true, allowReserved: false },
        tableName: { style: "form", explode: true, allowReserved: false },
        recordId: { style: "form", explode: true, allowReserved: false },
        actorId: { style: "form", explode: true, allowReserved: false },
        action: { style: "form", explode: true, allowReserved: false },
        from: { style: "form", explode: true, allowReserved: false },
        to: { style: "form", explode: true, allowReserved: false },
      },
    },
    "/projects": {
      query: {
        page: { style: "form", explode: true, allowReserved: false },
        limit: { style: "form", explode: true, allowReserved: false },
        search: { style: "form", explode: true, allowReserved: false },
      },
    },
    "/projects/{id}": { path: { id: { style: "simple", explode: false, allowReserved: false } } },
    "/project/members": { query: { projectId: { style: "form", explode: true, allowReserved: false } } },
    "/project/members/available": { query: { projectId: { style: "form", explode: true, allowReserved: false } } },
    "/boundaries": {
      query: {
        page: { style: "form", explode: true, allowReserved: false },
        limit: { style: "form", explode: true, allowReserved: false },
        projectId: { style: "form", explode: true, allowReserved: false },
        search: { style: "form", explode: true, allowReserved: false },
      },
    },
    "/boundaries/{id}/tiles/snapshot": {
      query: { zoom: { style: "form", explode: true, allowReserved: false } },
      path: { id: { style: "simple", explode: false, allowReserved: false } },
    },
    "/boundaries/{id}": { path: { id: { style: "simple", explode: false, allowReserved: false } } },
    "/boundaries/{id}/location": { path: { id: { style: "simple", explode: false, allowReserved: false } } },
    "/tiles/{z}/{x}/{y}": {
      path: {
        y: { style: "simple", explode: false, allowReserved: false },
        x: { style: "simple", explode: false, allowReserved: false },
        z: { style: "simple", explode: false, allowReserved: false },
      },
    },
    "/tiles/elevation/{z}/{x}/{y}": {
      path: {
        y: { style: "simple", explode: false, allowReserved: false },
        x: { style: "simple", explode: false, allowReserved: false },
        z: { style: "simple", explode: false, allowReserved: false },
      },
    },
    "/map/features": { query: { projectId: { style: "form", explode: true, allowReserved: false } } },
    "/regions": {
      query: {
        page: { style: "form", explode: true, allowReserved: false },
        limit: { style: "form", explode: true, allowReserved: false },
        projectId: { style: "form", explode: true, allowReserved: false },
        status: { style: "form", explode: true, allowReserved: false },
        search: { style: "form", explode: true, allowReserved: false },
      },
    },
    "/regions/{id}": { path: { id: { style: "simple", explode: false, allowReserved: false } } },
    "/regions/{id}/detail": { path: { id: { style: "simple", explode: false, allowReserved: false } } },
    "/regions/{id}/parcels": { path: { id: { style: "simple", explode: false, allowReserved: false } } },
    "/regions/{id}/blocks": { path: { id: { style: "simple", explode: false, allowReserved: false } } },
    "/blocks": {
      query: {
        page: { style: "form", explode: true, allowReserved: false },
        limit: { style: "form", explode: true, allowReserved: false },
        projectId: { style: "form", explode: true, allowReserved: false },
        regionId: { style: "form", explode: true, allowReserved: false },
        status: { style: "form", explode: true, allowReserved: false },
        search: { style: "form", explode: true, allowReserved: false },
      },
    },
    "/blocks/{id}": { path: { id: { style: "simple", explode: false, allowReserved: false } } },
    "/blocks/{id}/detail": { path: { id: { style: "simple", explode: false, allowReserved: false } } },
    "/blocks/{id}/parcels": { path: { id: { style: "simple", explode: false, allowReserved: false } } },
    "/parcels": {
      query: {
        page: { style: "form", explode: true, allowReserved: false },
        limit: { style: "form", explode: true, allowReserved: false },
        projectId: { style: "form", explode: true, allowReserved: false },
        regionId: { style: "form", explode: true, allowReserved: false },
        blockId: { style: "form", explode: true, allowReserved: false },
        status: { style: "form", explode: true, allowReserved: false },
        search: { style: "form", explode: true, allowReserved: false },
      },
    },
    "/parcels/{id}": { path: { id: { style: "simple", explode: false, allowReserved: false } } },
    "/parcels/{id}/detail": { path: { id: { style: "simple", explode: false, allowReserved: false } } },
    "/parcels/{id}/owners": { path: { id: { style: "simple", explode: false, allowReserved: false } } },
    "/owners": {
      query: {
        page: { style: "form", explode: true, allowReserved: false },
        limit: { style: "form", explode: true, allowReserved: false },
        projectId: { style: "form", explode: true, allowReserved: false },
        search: { style: "form", explode: true, allowReserved: false },
      },
    },
    "/owners/{id}": { path: { id: { style: "simple", explode: false, allowReserved: false } } },
    "/owners/{id}/parcels": { path: { id: { style: "simple", explode: false, allowReserved: false } } },
    "/users": {
      query: {
        page: { style: "form", explode: true, allowReserved: false },
        limit: { style: "form", explode: true, allowReserved: false },
        search: { style: "form", explode: true, allowReserved: false },
      },
    },
    "/users/{id}": { path: { id: { style: "simple", explode: false, allowReserved: false } } },
    "/project/roles": { query: { projectId: { style: "form", explode: true, allowReserved: false } } },
    "/project/roles/{roleId}": {
      query: { projectId: { style: "form", explode: true, allowReserved: false } },
      path: { roleId: { style: "simple", explode: false, allowReserved: false } },
    },
    "/documents": {
      query: {
        page: { style: "form", explode: true, allowReserved: false },
        limit: { style: "form", explode: true, allowReserved: false },
        projectId: { style: "form", explode: true, allowReserved: false },
        parcelId: { style: "form", explode: true, allowReserved: false },
        ownerId: { style: "form", explode: true, allowReserved: false },
        status: { style: "form", explode: true, allowReserved: false },
        search: { style: "form", explode: true, allowReserved: false },
      },
    },
    "/documents/{id}": { path: { id: { style: "simple", explode: false, allowReserved: false } } },
    "/documents/{id}/file": { path: { id: { style: "simple", explode: false, allowReserved: false } } },
    "/tickets": {
      query: {
        page: { style: "form", explode: true, allowReserved: false },
        limit: { style: "form", explode: true, allowReserved: false },
        projectId: { style: "form", explode: true, allowReserved: false },
        parcelId: { style: "form", explode: true, allowReserved: false },
        status: { style: "form", explode: true, allowReserved: false },
        subject: { style: "form", explode: true, allowReserved: false },
        title: { style: "form", explode: true, allowReserved: false },
        mine: { style: "form", explode: true, allowReserved: false },
      },
    },
    "/tickets/{id}": { path: { id: { style: "simple", explode: false, allowReserved: false } } },
    "/tickets/{id}/messages": {
      query: {
        page: { style: "form", explode: true, allowReserved: false },
        limit: { style: "form", explode: true, allowReserved: false },
      },
      path: { id: { style: "simple", explode: false, allowReserved: false } },
    },
  },
  patch: {
    "/projects/{id}": { path: { id: { style: "simple", explode: false, allowReserved: false } } },
    "/project/members/{userId}": {
      query: { projectId: { style: "form", explode: true, allowReserved: false } },
      path: { userId: { style: "simple", explode: false, allowReserved: false } },
    },
    "/boundaries/{id}": { path: { id: { style: "simple", explode: false, allowReserved: false } } },
    "/map/features/{id}": { path: { id: { style: "simple", explode: false, allowReserved: false } } },
    "/regions/{id}": { path: { id: { style: "simple", explode: false, allowReserved: false } } },
    "/blocks/{id}": { path: { id: { style: "simple", explode: false, allowReserved: false } } },
    "/parcels/{id}": { path: { id: { style: "simple", explode: false, allowReserved: false } } },
    "/parcels/{id}/owners/{ownerId}": {
      path: {
        id: { style: "simple", explode: false, allowReserved: false },
        ownerId: { style: "simple", explode: false, allowReserved: false },
      },
    },
    "/owners/{id}": { path: { id: { style: "simple", explode: false, allowReserved: false } } },
    "/users/{id}": { path: { id: { style: "simple", explode: false, allowReserved: false } } },
    "/users/{id}/profile": { path: { id: { style: "simple", explode: false, allowReserved: false } } },
    "/project/roles/{roleId}": {
      query: { projectId: { style: "form", explode: true, allowReserved: false } },
      path: { roleId: { style: "simple", explode: false, allowReserved: false } },
    },
    "/documents/{id}": { path: { id: { style: "simple", explode: false, allowReserved: false } } },
    "/tickets/{id}/status": { path: { id: { style: "simple", explode: false, allowReserved: false } } },
  },
  delete: {
    "/projects/{id}": { path: { id: { style: "simple", explode: false, allowReserved: false } } },
    "/project/members/{userId}": {
      query: { projectId: { style: "form", explode: true, allowReserved: false } },
      path: { userId: { style: "simple", explode: false, allowReserved: false } },
    },
    "/boundaries/{id}": { path: { id: { style: "simple", explode: false, allowReserved: false } } },
    "/map/features/{id}": { path: { id: { style: "simple", explode: false, allowReserved: false } } },
    "/regions/{id}": { path: { id: { style: "simple", explode: false, allowReserved: false } } },
    "/blocks/{id}": { path: { id: { style: "simple", explode: false, allowReserved: false } } },
    "/parcels/{id}": { path: { id: { style: "simple", explode: false, allowReserved: false } } },
    "/parcels/{id}/owners/{ownerId}": {
      path: {
        id: { style: "simple", explode: false, allowReserved: false },
        ownerId: { style: "simple", explode: false, allowReserved: false },
      },
    },
    "/owners/{id}": { path: { id: { style: "simple", explode: false, allowReserved: false } } },
    "/project/roles/{roleId}": {
      query: { projectId: { style: "form", explode: true, allowReserved: false } },
      path: { roleId: { style: "simple", explode: false, allowReserved: false } },
    },
    "/documents/{id}": { path: { id: { style: "simple", explode: false, allowReserved: false } } },
  },
  post: {
    "/project/members": { query: { projectId: { style: "form", explode: true, allowReserved: false } } },
    "/parcels/{id}/owners": { path: { id: { style: "simple", explode: false, allowReserved: false } } },
    "/users/{id}/phone/confirm": { path: { id: { style: "simple", explode: false, allowReserved: false } } },
    "/users/{id}/secondary-phone/confirm": { path: { id: { style: "simple", explode: false, allowReserved: false } } },
    "/project/roles": { query: { projectId: { style: "form", explode: true, allowReserved: false } } },
    "/parcels/{parcelId}/documents": { path: { parcelId: { style: "simple", explode: false, allowReserved: false } } },
    "/documents/{id}/review": { path: { id: { style: "simple", explode: false, allowReserved: false } } },
    "/documents/{id}/approve": { path: { id: { style: "simple", explode: false, allowReserved: false } } },
    "/documents/{id}/reject": { path: { id: { style: "simple", explode: false, allowReserved: false } } },
    "/tickets/{id}/messages": { path: { id: { style: "simple", explode: false, allowReserved: false } } },
    "/tickets/{id}/close": { path: { id: { style: "simple", explode: false, allowReserved: false } } },
  },
} as Partial<Record<string, Partial<Record<string, EndpointParameterStyles>>>>;
// </EndpointParameterStyles>

// <EndpointResponseFormats>
/** Non-json response body modes; missing entries default to `"json"`. SSE skips JSON parse + output validation. */
export const endpointResponseFormats = {} as Partial<{
  [M in keyof EndpointByMethod]: Partial<{ [P in keyof EndpointByMethod[M]]: ResponseFormat }>;
}>;
// </EndpointResponseFormats>

// <EndpointSecurityRequirements>
/** OpenAPI security requirements applied when an endpoint has no explicit entry. */
export const defaultSecurityRequirements = [["session"]] as SecurityRequirements;
/** Endpoint-specific security requirements that differ from the default. */
export const endpointSecurityRequirements = {
  post: {
    "/auth/register/verify": [],
    "/auth/login": [],
    "/auth/password/forgot": [],
    "/auth/password/reset": [],
    "/auth/login/otp/request": [],
    "/auth/login/otp/verify": [],
    "/auth/login/methods": [],
  },
  get: { "/tiles/{z}/{x}/{y}": [], "/tiles/elevation/{z}/{x}/{y}": [] },
} as Partial<{ [M in keyof EndpointByMethod]: Partial<{ [P in keyof EndpointByMethod[M]]: SecurityRequirements }> }>;
// </EndpointSecurityRequirements>

export type DefaultEndpoint = {
  parameters?: EndpointParameters | undefined;
  responses?: Record<string, unknown>;
  responseHeaders?: Record<string, unknown>;
};

export type Endpoint<TConfig extends DefaultEndpoint = DefaultEndpoint> = {
  operationId: string;
  method: Method;
  path: string;
  requestFormat: RequestFormat;
  responseFormat: ResponseFormat;
  parameters?: TConfig["parameters"];
  meta: {
    alias: string;
    hasParameters: boolean;
    areParametersRequired: boolean;
  };
  responses?: TConfig["responses"];
  responseHeaders?: TConfig["responseHeaders"];
};

/**
 * Minimal response surface used by ApiClient — avoids depending on the DOM `Response`
 * global (helpful for Node without DOM lib). Structural typing accepts fetch Response.
 */
export interface FetcherResponse {
  ok: boolean;
  status: number;
  statusText: string;
  headers: {
    get(name: string): string | null;
    getSetCookie?: () => string[];
  };
  /** Present on fetch Response; used for SSE / streaming bodies. */
  body?: ReadableStream<Uint8Array> | null;
  json(): Promise<unknown>;
  text(): Promise<string>;
  arrayBuffer(): Promise<ArrayBuffer>;
  clone(): FetcherResponse;
}

export interface Fetcher {
  decodePathParams?: (path: string, pathParams: unknown, styles?: Record<string, ParameterSerialization>) => string;
  encodeSearchParams?: (
    searchParams: unknown,
    styles?: Record<string, ParameterSerialization>,
  ) => URLSearchParams | undefined;
  /** Merge cookie params into request headers (default: Cookie header). */
  encodeCookies?: (cookies: unknown, headers: Headers) => void;
  //
  fetch: (input: {
    method: Method;
    url: URL;
    urlSearchParams?: URLSearchParams | undefined;
    parameters?: EndpointParameters | undefined;
    path: string;
    /** How to encode `parameters.body` (from OpenAPI requestBody content type). */
    requestFormat: RequestFormat;
    /** OpenAPI parameter serialization metadata for the current endpoint. */
    parameterStyles?: EndpointParameterStyles;
    /** OpenAPI security requirements for this operation. Empty means no credentials are required. */
    security?: SecurityRequirements;
    overrides?: RequestInit;
    throwOnStatusError?: boolean;
  }) => Promise<FetcherResponse>;
  parseResponseData?: (response: FetcherResponse) => Promise<unknown>;
}

export const successStatusCodes = [
  200, 201, 202, 203, 204, 205, 206, 207, 208, 226, 300, 301, 302, 303, 304, 305, 306, 307, 308,
] as const;
export type SuccessStatusCode = (typeof successStatusCodes)[number];

export const errorStatusCodes = [
  400, 401, 402, 403, 404, 405, 406, 407, 408, 409, 410, 411, 412, 413, 414, 415, 416, 417, 418, 421, 422, 423, 424,
  425, 426, 428, 429, 431, 451, 500, 501, 502, 503, 504, 505, 506, 507, 508, 510, 511,
] as const;
export type ErrorStatusCode = (typeof errorStatusCodes)[number];

// Taken from https://github.com/unjs/fetchdts/blob/ec4eaeab5d287116171fc1efd61f4a1ad34e4609/src/fetch.ts#L3
export interface TypedHeaders<TypedHeaderValues = unknown> extends Omit<
  Headers,
  "append" | "delete" | "get" | "getSetCookie" | "has" | "set" | "forEach"
> {
  /** [MDN Reference](https://developer.mozilla.org/docs/Web/API/Headers/append) */
  append: <Name extends Extract<keyof TypedHeaderValues, string> | (string & {})>(
    name: Name,
    value: Lowercase<Name> extends keyof TypedHeaderValues ? TypedHeaderValues[Lowercase<Name>] : string,
  ) => void;
  /** [MDN Reference](https://developer.mozilla.org/docs/Web/API/Headers/delete) */
  delete: <Name extends Extract<keyof TypedHeaderValues, string> | (string & {})>(name: Name) => void;
  /** [MDN Reference](https://developer.mozilla.org/docs/Web/API/Headers/get) */
  get: <Name extends Extract<keyof TypedHeaderValues, string> | (string & {})>(
    name: Name,
  ) => (Lowercase<Name> extends keyof TypedHeaderValues ? TypedHeaderValues[Lowercase<Name>] : string) | null;
  /** [MDN Reference](https://developer.mozilla.org/docs/Web/API/Headers/getSetCookie) */
  getSetCookie: () => string[];
  /** [MDN Reference](https://developer.mozilla.org/docs/Web/API/Headers/has) */
  has: <Name extends Extract<keyof TypedHeaderValues, string> | (string & {})>(name: Name) => boolean;
  /** [MDN Reference](https://developer.mozilla.org/docs/Web/API/Headers/set) */
  set: <Name extends Extract<keyof TypedHeaderValues, string> | (string & {})>(
    name: Name,
    value: Lowercase<Name> extends keyof TypedHeaderValues ? TypedHeaderValues[Lowercase<Name>] : string,
  ) => void;
  forEach: (
    callbackfn: (
      value: TypedHeaderValues[keyof TypedHeaderValues] | (string & {}),
      key: Extract<keyof TypedHeaderValues, string> | (string & {}),
      parent: TypedHeaders<TypedHeaderValues>,
    ) => void,
    thisArg?: unknown,
  ) => void;
}

/** @see https://developer.mozilla.org/en-US/docs/Web/API/Response */
export interface TypedSuccessResponse<TSuccess, TStatusCode, THeaders> extends Omit<
  FetcherResponse,
  "ok" | "status" | "json" | "headers"
> {
  ok: true;
  status: TStatusCode;
  headers: never extends THeaders ? FetcherResponse["headers"] : TypedHeaders<THeaders>;
  data: TSuccess;
  /** [MDN Reference](https://developer.mozilla.org/en-US/docs/Web/API/Response/json) */
  json: () => Promise<TSuccess>;
}

/** @see https://developer.mozilla.org/en-US/docs/Web/API/Response */
export interface TypedErrorResponse<TData, TStatusCode, THeaders> extends Omit<
  FetcherResponse,
  "ok" | "status" | "json" | "headers"
> {
  ok: false;
  status: TStatusCode;
  headers: never extends THeaders ? FetcherResponse["headers"] : TypedHeaders<THeaders>;
  data: TData;
  /** [MDN Reference](https://developer.mozilla.org/en-US/docs/Web/API/Response/json) */
  json: () => Promise<TData>;
}

type StatusCodeFromKey<TKey> = TKey extends `${infer TStatusCode extends number}`
  ? TStatusCode
  : TKey extends number
    ? TKey
    : never;

export type TypedApiResponse<TAllResponses = {}, THeaders = {}> = {
  [K in keyof TAllResponses]: StatusCodeFromKey<K> extends infer TStatusCode extends number
    ? TStatusCode extends SuccessStatusCode
      ? TypedSuccessResponse<TAllResponses[K], TStatusCode, K extends keyof THeaders ? THeaders[K] : never>
      : TypedErrorResponse<TAllResponses[K], TStatusCode, K extends keyof THeaders ? THeaders[K] : never>
    : never;
}[keyof TAllResponses];

type __TypedOpenapiSchema<TOutput, TInput = TOutput> = {
  readonly __typedOpenapiOutput: TOutput;
  readonly __typedOpenapiInput: TInput;
};
type OptionalUndefinedKeys<T> = {
  [K in keyof T as undefined extends T[K] ? never : K]: T[K];
} & {
  [K in keyof T as undefined extends T[K] ? K : never]?: Exclude<T[K], undefined>;
};
export type InferSchemaValue<T> = T extends string | number | boolean | bigint | symbol | null | undefined
  ? T
  : T extends __TypedOpenapiSchema<infer O>
    ? O
    : T extends z.ZodType
      ? z.infer<T>
      : T extends (...args: never[]) => unknown
        ? T
        : T extends object
          ? { [K in keyof T]: InferSchemaValue<T[K]> }
          : T;
type InferSchemaInputRaw<T> = T extends string | number | boolean | bigint | symbol | null | undefined
  ? T
  : T extends __TypedOpenapiSchema<infer _O, infer I>
    ? I
    : T extends z.ZodType
      ? z.input<T>
      : T extends (...args: never[]) => unknown
        ? T
        : T extends object
          ? { [K in keyof T]: InferSchemaInputRaw<T[K]> }
          : T;
type InferSchemaInput<T> = OptionalUndefinedKeys<InferSchemaInputRaw<T>>;

export type SafeApiResponse<TEndpoint> = TEndpoint extends { responses: infer TResponses }
  ? TResponses extends Record<string | number, unknown>
    ? TypedApiResponse<
        InferSchemaValue<TResponses>,
        TEndpoint extends { responseHeaders: infer THeaders } ? InferSchemaValue<THeaders> : never
      >
    : never
  : never;

export type InferResponseByStatus<TEndpoint, TStatusCode> = Extract<
  SafeApiResponse<TEndpoint>,
  { status: TStatusCode }
>;

/**
 * Success-body payload — InferSchemaValue only on success statuses.
 * Filter with extends {} like the old Extract { data: {} } so unknown bodies (e.g. 304) drop out.
 */
export type InferSuccessData<TEndpoint> = TEndpoint extends { responses: infer TResponses }
  ? {
      [K in keyof TResponses]: StatusCodeFromKey<K> extends infer TStatusCode extends number
        ? TStatusCode extends SuccessStatusCode
          ? Extract<InferSchemaValue<TResponses[K]>, {}>
          : never
        : never;
    }[keyof TResponses]
  : never;

type RequiredKeys<T> = {
  [P in keyof T]-?: undefined extends T[P] ? never : P;
}[keyof T];

type MaybeOptionalArg<T> = RequiredKeys<T> extends never ? [config?: T] : [config: T];
type NotNever<T> = [T] extends [never] ? false : true;

export type ApiQueryOptions = {
  /** Override whether a generated TanStack Query consumes TanStack Query's AbortSignal. */
  consumeQuerySignal?: boolean;
};

/** Call options merged onto inferred endpoint parameters. */
type ApiRequestOptions = {
  overrides?: RequestInit;
  queryOptions?: ApiQueryOptions;
  withResponse?: boolean;
  throwOnStatusError?: boolean;
  validate?: ValidateSide;
};

/** Parameter bag for an endpoint + request options. */
export type ApiCallParams<TEndpoint> = TEndpoint extends { parameters: infer UParams }
  ? NotNever<InferSchemaInput<UParams>> extends true
    ? InferSchemaInput<UParams> & ApiRequestOptions
    : ApiRequestOptions
  : ApiRequestOptions;

/** Resolve response type from withResponse flag on the call config. */
export type ApiCallResult<TEndpoint, TParams> = TParams extends { withResponse: true }
  ? SafeApiResponse<TEndpoint>
  : InferSuccessData<TEndpoint>;

export type ValidateSide = "none" | "input" | "output" | "both";
export type OnValidate = (ctx: {
  side: "input" | "output";
  method: string;
  path: string;
  schema: unknown;
  value: unknown;
}) => unknown | Promise<unknown>;

// </ApiClientTypes>

// <TypedStatusError>
export class TypedStatusError<TData = unknown> extends Error {
  response: TypedErrorResponse<TData, ErrorStatusCode, unknown>;
  status: number;
  constructor(response: TypedErrorResponse<TData, ErrorStatusCode, unknown>) {
    super(`HTTP ${response.status}: ${response.statusText}`);
    this.name = "TypedStatusError";
    this.response = response;
    this.status = response.status;
  }
}
// </TypedStatusError>

// <ValidateHelpers>
const defaultParse = (schema: unknown, value: unknown): unknown => {
  return (schema as { parse: (v: unknown) => unknown }).parse(value);
};

const runValidate = async (ctx: {
  side: "input" | "output";
  method: string;
  path: string;
  schema: unknown;
  value: unknown;
  onValidate?: OnValidate;
}): Promise<unknown> => {
  if (ctx.onValidate) return ctx.onValidate(ctx);
  return defaultParse(ctx.schema, ctx.value);
};
// </ValidateHelpers>

// <ApiClient>
const isPlainObject = (value: unknown): value is Record<string, unknown> => {
  if (value === null || typeof value !== "object") return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
};

export class ApiClient {
  baseUrl: string = "";
  successStatusCodes = successStatusCodes;
  errorStatusCodes = errorStatusCodes;
  validate: ValidateSide = "both";
  onValidate?: OnValidate;

  constructor(
    public fetcher: Fetcher,
    options?: { validate?: ValidateSide; onValidate?: OnValidate },
  ) {
    if (options?.validate !== undefined) this.validate = options.validate;
    if (options?.onValidate) this.onValidate = options.onValidate;
  }

  setBaseUrl(baseUrl: string) {
    this.baseUrl = baseUrl;
    return this;
  }

  setValidate(validate: ValidateSide) {
    this.validate = validate;
    return this;
  }

  setOnValidate(onValidate: OnValidate | undefined) {
    if (onValidate === undefined) {
      delete this.onValidate;
    } else {
      this.onValidate = onValidate;
    }
    return this;
  }

  /**
   * Replace path parameters in URL
   * Supports both OpenAPI format {param} and Express format :param
   */
  defaultDecodePathParams = (url: string, params: unknown, styles?: Record<string, ParameterSerialization>): string => {
    const record = (params ?? {}) as Record<string, unknown>;
    const encode = (value: unknown) => encodeURIComponent(String(value));
    const serialize = (key: string, value: unknown): string => {
      const parameterStyle = styles?.[key];
      const style = parameterStyle?.style ?? "simple";
      const explode = parameterStyle?.explode ?? false;
      if (style === "label") {
        if (Array.isArray(value))
          return (
            "." +
            value
              .filter((item) => item != null)
              .map(encode)
              .join(explode ? "." : ",")
          );
        if (isPlainObject(value)) {
          const entries = Object.entries(value as Record<string, unknown>).filter(([, item]) => item != null);
          return (
            "." +
            (explode
              ? entries.map(([name, item]) => encode(name) + "=" + encode(item)).join(".")
              : entries.flatMap(([name, item]) => [encode(name), encode(item)]).join(","))
          );
        }
        return "." + encode(value);
      }
      if (style === "matrix") {
        if (Array.isArray(value))
          return explode
            ? value
                .filter((item) => item != null)
                .map((item) => ";" + key + "=" + encode(item))
                .join("")
            : ";" +
                key +
                "=" +
                value
                  .filter((item) => item != null)
                  .map(encode)
                  .join(",");
        if (isPlainObject(value)) {
          const entries = Object.entries(value as Record<string, unknown>).filter(([, item]) => item != null);
          return explode
            ? entries.map(([name, item]) => ";" + encode(name) + "=" + encode(item)).join("")
            : ";" + key + "=" + entries.flatMap(([name, item]) => [encode(name), encode(item)]).join(",");
        }
        return ";" + key + "=" + encode(value);
      }
      if (Array.isArray(value))
        return value
          .filter((item) => item != null)
          .map(encode)
          .join(",");
      if (isPlainObject(value)) {
        return Object.entries(value as Record<string, unknown>)
          .filter(([, item]) => item != null)
          .map(([name, item]) => (explode ? encode(name) + "=" + encode(item) : [encode(name), encode(item)]))
          .flat()
          .join(",");
      }
      return encode(value);
    };
    return url
      .replace(/{([^}]+)}/g, (_, key: string) => (record[key] != null ? serialize(key, record[key]) : `{${key}}`))
      .replace(/:([a-zA-Z0-9_]+)/g, (_, key: string) =>
        record[key] != null ? serialize(key, record[key]) : `:${key}`,
      );
  };

  /** Uses URLSearchParams, skips null/undefined values */
  defaultEncodeSearchParams = (
    queryParams: unknown,
    styles?: Record<string, ParameterSerialization>,
  ): URLSearchParams | undefined => {
    if (!queryParams || typeof queryParams !== "object") return;

    const searchParams = new URLSearchParams();
    const rawEntries: Array<{ key: string; value: string; allowReserved: boolean }> = [];
    const append = (key: string, value: unknown, allowReserved = false) => {
      const stringValue = String(value);
      searchParams.append(key, stringValue);
      rawEntries.push({ key, value: stringValue, allowReserved });
    };
    const encodeQueryComponent = (value: string, allowReserved: boolean) => {
      const encoded = encodeURIComponent(value);
      return allowReserved
        ? encoded.replace(/%3A|%2F|%3F|%40|%21|%24|%26|%27|%28|%29|%2A|%2B|%2C|%3B|%3D|%5B|%5D/gi, (part) =>
            decodeURIComponent(part),
          )
        : encoded;
    };
    Object.defineProperty(searchParams, "toString", {
      value: () =>
        rawEntries
          .map(
            ({ key, value, allowReserved }) =>
              `${encodeQueryComponent(key, false)}=${encodeQueryComponent(value, allowReserved)}`,
          )
          .join("&"),
    });
    Object.entries(queryParams as Record<string, unknown>).forEach(([key, value]) => {
      if (value != null) {
        // Skip null/undefined values
        const parameterStyle = styles?.[key];
        const style = parameterStyle?.style ?? "form";
        const explode = parameterStyle?.explode ?? true;
        const allowReserved = parameterStyle?.allowReserved === true;
        if (Array.isArray(value)) {
          if (style === "spaceDelimited")
            append(
              key,
              value
                .filter((item) => item != null)
                .map(String)
                .join(" "),
              allowReserved,
            );
          else if (style === "pipeDelimited")
            append(
              key,
              value
                .filter((item) => item != null)
                .map(String)
                .join("|"),
              allowReserved,
            );
          else if (explode) value.forEach((val) => val != null && append(key, val, allowReserved));
          else
            append(
              key,
              value
                .filter((item) => item != null)
                .map(String)
                .join(","),
              allowReserved,
            );
        } else if (isPlainObject(value)) {
          const entries = Object.entries(value as Record<string, unknown>).filter(
            ([, nestedValue]) => nestedValue != null,
          );
          if (style === "deepObject") {
            for (const [nestedKey, nestedValue] of entries) {
              if (Array.isArray(nestedValue))
                nestedValue.forEach((item) => item != null && append(`${key}[${nestedKey}]`, item, allowReserved));
              else append(`${key}[${nestedKey}]`, nestedValue, allowReserved);
            }
          } else if (explode) {
            for (const [nestedKey, nestedValue] of entries) {
              if (Array.isArray(nestedValue))
                nestedValue.forEach((item) => item != null && append(nestedKey, item, allowReserved));
              else append(nestedKey, nestedValue, allowReserved);
            }
          } else {
            append(
              key,
              entries
                .flatMap(([nestedKey, nestedValue]) => [
                  nestedKey,
                  ...(Array.isArray(nestedValue) ? nestedValue : [nestedValue]),
                ])
                .map(String)
                .join(","),
              allowReserved,
            );
          }
        } else {
          append(key, value, allowReserved);
        }
      }
    });

    return searchParams;
  };

  /** Append cookie params as a Cookie header (or merge into existing). */
  defaultEncodeCookies = (cookies: unknown, headers: Headers): void => {
    if (!cookies || typeof cookies !== "object") return;
    const parts = Object.entries(cookies as Record<string, unknown>)
      .filter(([, value]) => value != null)
      .map(([key, value]) => `${key}=${String(value)}`);
    if (!parts.length) return;
    const existing = headers.get("cookie");
    headers.set("cookie", existing ? `${existing}; ${parts.join("; ")}` : parts.join("; "));
  };

  defaultParseResponseData = async (response: FetcherResponse): Promise<unknown> => {
    const contentType = response.headers.get("content-type") ?? "";
    const normalizedContentType = contentType.toLowerCase();
    if (normalizedContentType.includes("text/event-stream")) {
      return response.body ?? null;
    }
    if (normalizedContentType.startsWith("text/")) {
      return await response.text();
    }

    if (normalizedContentType.startsWith("application/octet-stream")) {
      return new Blob([await response.arrayBuffer()]);
    }

    if (
      normalizedContentType.includes("application/json") ||
      (normalizedContentType.includes("application/") && normalizedContentType.includes("json")) ||
      normalizedContentType === "*/*"
    ) {
      try {
        return await response.json();
      } catch {
        return undefined;
      }
    }

    return;
  };

  // <ApiClient.post>
  post<Path extends keyof PostEndpoints, TEndpoint extends PostEndpoints[Path]>(
    path: Path,
    ...params: MaybeOptionalArg<
      TEndpoint extends { parameters: infer UParams }
        ? NotNever<InferSchemaInput<UParams>> extends true
          ? InferSchemaInput<UParams> & {
              overrides?: RequestInit;
              queryOptions?: ApiQueryOptions;
              withResponse: true;
              throwOnStatusError?: boolean;
              validate?: ValidateSide;
            }
          : {
              overrides?: RequestInit;
              queryOptions?: ApiQueryOptions;
              withResponse: true;
              throwOnStatusError?: boolean;
              validate?: ValidateSide;
            }
        : {
            overrides?: RequestInit;
            queryOptions?: ApiQueryOptions;
            withResponse: true;
            throwOnStatusError?: boolean;
            validate?: ValidateSide;
          }
    >
  ): Promise<SafeApiResponse<TEndpoint>>;

  post<Path extends keyof PostEndpoints, TEndpoint extends PostEndpoints[Path]>(
    path: Path,
    ...params: MaybeOptionalArg<
      TEndpoint extends { parameters: infer UParams }
        ? NotNever<InferSchemaInput<UParams>> extends true
          ? InferSchemaInput<UParams> & {
              overrides?: RequestInit;
              queryOptions?: ApiQueryOptions;
              withResponse?: false;
              throwOnStatusError?: boolean;
              validate?: ValidateSide;
            }
          : {
              overrides?: RequestInit;
              queryOptions?: ApiQueryOptions;
              withResponse?: false;
              throwOnStatusError?: boolean;
              validate?: ValidateSide;
            }
        : {
            overrides?: RequestInit;
            queryOptions?: ApiQueryOptions;
            withResponse?: false;
            throwOnStatusError?: boolean;
            validate?: ValidateSide;
          }
    >
  ): Promise<InferSuccessData<TEndpoint>>;

  post<Path extends keyof PostEndpoints>(path: Path, ...params: [config?: unknown]): Promise<unknown> {
    return this.request("post", path, params[0] as never) as Promise<unknown>;
  }
  // </ApiClient.post>

  // <ApiClient.get>
  get<Path extends keyof GetEndpoints, TEndpoint extends GetEndpoints[Path]>(
    path: Path,
    ...params: MaybeOptionalArg<
      TEndpoint extends { parameters: infer UParams }
        ? NotNever<InferSchemaInput<UParams>> extends true
          ? InferSchemaInput<UParams> & {
              overrides?: RequestInit;
              queryOptions?: ApiQueryOptions;
              withResponse: true;
              throwOnStatusError?: boolean;
              validate?: ValidateSide;
            }
          : {
              overrides?: RequestInit;
              queryOptions?: ApiQueryOptions;
              withResponse: true;
              throwOnStatusError?: boolean;
              validate?: ValidateSide;
            }
        : {
            overrides?: RequestInit;
            queryOptions?: ApiQueryOptions;
            withResponse: true;
            throwOnStatusError?: boolean;
            validate?: ValidateSide;
          }
    >
  ): Promise<SafeApiResponse<TEndpoint>>;

  get<Path extends keyof GetEndpoints, TEndpoint extends GetEndpoints[Path]>(
    path: Path,
    ...params: MaybeOptionalArg<
      TEndpoint extends { parameters: infer UParams }
        ? NotNever<InferSchemaInput<UParams>> extends true
          ? InferSchemaInput<UParams> & {
              overrides?: RequestInit;
              queryOptions?: ApiQueryOptions;
              withResponse?: false;
              throwOnStatusError?: boolean;
              validate?: ValidateSide;
            }
          : {
              overrides?: RequestInit;
              queryOptions?: ApiQueryOptions;
              withResponse?: false;
              throwOnStatusError?: boolean;
              validate?: ValidateSide;
            }
        : {
            overrides?: RequestInit;
            queryOptions?: ApiQueryOptions;
            withResponse?: false;
            throwOnStatusError?: boolean;
            validate?: ValidateSide;
          }
    >
  ): Promise<InferSuccessData<TEndpoint>>;

  get<Path extends keyof GetEndpoints>(path: Path, ...params: [config?: unknown]): Promise<unknown> {
    return this.request("get", path, params[0] as never) as Promise<unknown>;
  }
  // </ApiClient.get>

  // <ApiClient.put>
  put<Path extends keyof PutEndpoints, TEndpoint extends PutEndpoints[Path]>(
    path: Path,
    ...params: MaybeOptionalArg<
      TEndpoint extends { parameters: infer UParams }
        ? NotNever<InferSchemaInput<UParams>> extends true
          ? InferSchemaInput<UParams> & {
              overrides?: RequestInit;
              queryOptions?: ApiQueryOptions;
              withResponse: true;
              throwOnStatusError?: boolean;
              validate?: ValidateSide;
            }
          : {
              overrides?: RequestInit;
              queryOptions?: ApiQueryOptions;
              withResponse: true;
              throwOnStatusError?: boolean;
              validate?: ValidateSide;
            }
        : {
            overrides?: RequestInit;
            queryOptions?: ApiQueryOptions;
            withResponse: true;
            throwOnStatusError?: boolean;
            validate?: ValidateSide;
          }
    >
  ): Promise<SafeApiResponse<TEndpoint>>;

  put<Path extends keyof PutEndpoints, TEndpoint extends PutEndpoints[Path]>(
    path: Path,
    ...params: MaybeOptionalArg<
      TEndpoint extends { parameters: infer UParams }
        ? NotNever<InferSchemaInput<UParams>> extends true
          ? InferSchemaInput<UParams> & {
              overrides?: RequestInit;
              queryOptions?: ApiQueryOptions;
              withResponse?: false;
              throwOnStatusError?: boolean;
              validate?: ValidateSide;
            }
          : {
              overrides?: RequestInit;
              queryOptions?: ApiQueryOptions;
              withResponse?: false;
              throwOnStatusError?: boolean;
              validate?: ValidateSide;
            }
        : {
            overrides?: RequestInit;
            queryOptions?: ApiQueryOptions;
            withResponse?: false;
            throwOnStatusError?: boolean;
            validate?: ValidateSide;
          }
    >
  ): Promise<InferSuccessData<TEndpoint>>;

  put<Path extends keyof PutEndpoints>(path: Path, ...params: [config?: unknown]): Promise<unknown> {
    return this.request("put", path, params[0] as never) as Promise<unknown>;
  }
  // </ApiClient.put>

  // <ApiClient.patch>
  patch<Path extends keyof PatchEndpoints, TEndpoint extends PatchEndpoints[Path]>(
    path: Path,
    ...params: MaybeOptionalArg<
      TEndpoint extends { parameters: infer UParams }
        ? NotNever<InferSchemaInput<UParams>> extends true
          ? InferSchemaInput<UParams> & {
              overrides?: RequestInit;
              queryOptions?: ApiQueryOptions;
              withResponse: true;
              throwOnStatusError?: boolean;
              validate?: ValidateSide;
            }
          : {
              overrides?: RequestInit;
              queryOptions?: ApiQueryOptions;
              withResponse: true;
              throwOnStatusError?: boolean;
              validate?: ValidateSide;
            }
        : {
            overrides?: RequestInit;
            queryOptions?: ApiQueryOptions;
            withResponse: true;
            throwOnStatusError?: boolean;
            validate?: ValidateSide;
          }
    >
  ): Promise<SafeApiResponse<TEndpoint>>;

  patch<Path extends keyof PatchEndpoints, TEndpoint extends PatchEndpoints[Path]>(
    path: Path,
    ...params: MaybeOptionalArg<
      TEndpoint extends { parameters: infer UParams }
        ? NotNever<InferSchemaInput<UParams>> extends true
          ? InferSchemaInput<UParams> & {
              overrides?: RequestInit;
              queryOptions?: ApiQueryOptions;
              withResponse?: false;
              throwOnStatusError?: boolean;
              validate?: ValidateSide;
            }
          : {
              overrides?: RequestInit;
              queryOptions?: ApiQueryOptions;
              withResponse?: false;
              throwOnStatusError?: boolean;
              validate?: ValidateSide;
            }
        : {
            overrides?: RequestInit;
            queryOptions?: ApiQueryOptions;
            withResponse?: false;
            throwOnStatusError?: boolean;
            validate?: ValidateSide;
          }
    >
  ): Promise<InferSuccessData<TEndpoint>>;

  patch<Path extends keyof PatchEndpoints>(path: Path, ...params: [config?: unknown]): Promise<unknown> {
    return this.request("patch", path, params[0] as never) as Promise<unknown>;
  }
  // </ApiClient.patch>

  // <ApiClient.delete>
  delete<Path extends keyof DeleteEndpoints, TEndpoint extends DeleteEndpoints[Path]>(
    path: Path,
    ...params: MaybeOptionalArg<
      TEndpoint extends { parameters: infer UParams }
        ? NotNever<InferSchemaInput<UParams>> extends true
          ? InferSchemaInput<UParams> & {
              overrides?: RequestInit;
              queryOptions?: ApiQueryOptions;
              withResponse: true;
              throwOnStatusError?: boolean;
              validate?: ValidateSide;
            }
          : {
              overrides?: RequestInit;
              queryOptions?: ApiQueryOptions;
              withResponse: true;
              throwOnStatusError?: boolean;
              validate?: ValidateSide;
            }
        : {
            overrides?: RequestInit;
            queryOptions?: ApiQueryOptions;
            withResponse: true;
            throwOnStatusError?: boolean;
            validate?: ValidateSide;
          }
    >
  ): Promise<SafeApiResponse<TEndpoint>>;

  delete<Path extends keyof DeleteEndpoints, TEndpoint extends DeleteEndpoints[Path]>(
    path: Path,
    ...params: MaybeOptionalArg<
      TEndpoint extends { parameters: infer UParams }
        ? NotNever<InferSchemaInput<UParams>> extends true
          ? InferSchemaInput<UParams> & {
              overrides?: RequestInit;
              queryOptions?: ApiQueryOptions;
              withResponse?: false;
              throwOnStatusError?: boolean;
              validate?: ValidateSide;
            }
          : {
              overrides?: RequestInit;
              queryOptions?: ApiQueryOptions;
              withResponse?: false;
              throwOnStatusError?: boolean;
              validate?: ValidateSide;
            }
        : {
            overrides?: RequestInit;
            queryOptions?: ApiQueryOptions;
            withResponse?: false;
            throwOnStatusError?: boolean;
            validate?: ValidateSide;
          }
    >
  ): Promise<InferSuccessData<TEndpoint>>;

  delete<Path extends keyof DeleteEndpoints>(path: Path, ...params: [config?: unknown]): Promise<unknown> {
    return this.request("delete", path, params[0] as never) as Promise<unknown>;
  }
  // </ApiClient.delete>

  // <ApiClient.request>
  /**
   * Generic request method with full type-safety for any endpoint
   */
  request<
    TMethod extends keyof EndpointByMethod,
    TPath extends keyof EndpointByMethod[TMethod],
    TEndpoint extends EndpointByMethod[TMethod][TPath],
  >(
    method: TMethod,
    path: TPath,
    ...params: MaybeOptionalArg<
      TEndpoint extends { parameters: infer UParams }
        ? NotNever<InferSchemaInput<UParams>> extends true
          ? InferSchemaInput<UParams> & {
              overrides?: RequestInit;
              queryOptions?: ApiQueryOptions;
              withResponse: true;
              throwOnStatusError?: boolean;
              validate?: ValidateSide;
            }
          : {
              overrides?: RequestInit;
              queryOptions?: ApiQueryOptions;
              withResponse: true;
              throwOnStatusError?: boolean;
              validate?: ValidateSide;
            }
        : {
            overrides?: RequestInit;
            queryOptions?: ApiQueryOptions;
            withResponse: true;
            throwOnStatusError?: boolean;
            validate?: ValidateSide;
          }
    >
  ): Promise<SafeApiResponse<TEndpoint>>;

  request<
    TMethod extends keyof EndpointByMethod,
    TPath extends keyof EndpointByMethod[TMethod],
    TEndpoint extends EndpointByMethod[TMethod][TPath],
  >(
    method: TMethod,
    path: TPath,
    ...params: MaybeOptionalArg<
      TEndpoint extends { parameters: infer UParams }
        ? NotNever<InferSchemaInput<UParams>> extends true
          ? InferSchemaInput<UParams> & {
              overrides?: RequestInit;
              queryOptions?: ApiQueryOptions;
              withResponse?: false;
              throwOnStatusError?: boolean;
              validate?: ValidateSide;
            }
          : {
              overrides?: RequestInit;
              queryOptions?: ApiQueryOptions;
              withResponse?: false;
              throwOnStatusError?: boolean;
              validate?: ValidateSide;
            }
        : {
            overrides?: RequestInit;
            queryOptions?: ApiQueryOptions;
            withResponse?: false;
            throwOnStatusError?: boolean;
            validate?: ValidateSide;
          }
    >
  ): Promise<InferSuccessData<TEndpoint>>;

  request<
    TMethod extends keyof EndpointByMethod,
    TPath extends keyof EndpointByMethod[TMethod],
    TEndpoint extends EndpointByMethod[TMethod][TPath],
  >(method: TMethod, path: TPath, ...params: [config?: unknown]): Promise<unknown> {
    return (async () => {
      const requestParams = params[0] as
        | (EndpointParameters & {
            overrides?: RequestInit;
            queryOptions?: ApiQueryOptions;
            withResponse?: boolean;
            throwOnStatusError?: boolean;
            validate?: ValidateSide;
          })
        | undefined;
      const withResponse = requestParams?.withResponse;
      const throwOnStatusError = requestParams?.throwOnStatusError ?? (withResponse ? false : true);
      let overrides = requestParams?.overrides;
      const validateSide: ValidateSide = requestParams?.validate ?? this.validate;

      const parametersToSend: EndpointParameters = {};
      if (requestParams?.body !== undefined) parametersToSend.body = requestParams.body;
      if (requestParams?.query !== undefined) parametersToSend.query = requestParams.query;
      if (requestParams?.header !== undefined) parametersToSend.header = requestParams.header;
      if (requestParams?.path !== undefined) parametersToSend.path = requestParams.path;
      if (requestParams?.cookie !== undefined) parametersToSend.cookie = requestParams.cookie;

      type RuntimeEndpoint = {
        parameters?: Partial<Record<"body" | "query" | "header" | "path" | "cookie", unknown>>;
        responses?: Record<string, unknown>;
      };
      const endpointSchema = EndpointByMethod[method][path] as RuntimeEndpoint;
      const shouldValidateInput = validateSide === "input" || validateSide === "both";
      if (shouldValidateInput && endpointSchema.parameters) {
        const paramSchema = endpointSchema.parameters;
        for (const key of ["body", "query", "header", "path", "cookie"] as const) {
          const schema = paramSchema[key];
          const value = parametersToSend[key];
          if (schema !== undefined && value !== undefined) {
            parametersToSend[key] = await runValidate({
              side: "input",
              method: String(method),
              path: String(path),
              schema,
              value,
              ...(this.onValidate ? { onValidate: this.onValidate } : {}),
            });
          }
        }
      }

      const resolvedPath = (this.fetcher.decodePathParams ?? this.defaultDecodePathParams)(
        this.baseUrl + (path as string),
        parametersToSend.path ?? {},
        endpointParameterStyles[method]?.[path]?.path,
      );
      const url = new URL(resolvedPath);
      const urlSearchParams = (this.fetcher.encodeSearchParams ?? this.defaultEncodeSearchParams)(
        parametersToSend.query,
        endpointParameterStyles[method]?.[path]?.query,
      );

      if (parametersToSend.cookie) {
        const headers = new Headers((overrides as RequestInit | undefined)?.headers);
        (this.fetcher.encodeCookies ?? this.defaultEncodeCookies)(parametersToSend.cookie, headers);
        overrides = { ...overrides, headers };
      }

      const parameterStyles = endpointParameterStyles[method]?.[path as string];
      const response = await this.fetcher.fetch({
        method: method,
        path: path as string,
        url,
        ...(urlSearchParams ? { urlSearchParams } : {}),
        ...(Object.keys(parametersToSend).length ? { parameters: parametersToSend } : {}),
        requestFormat: endpointRequestFormats[method]?.[path] ?? "json",
        ...(parameterStyles ? { parameterStyles } : {}),
        security: endpointSecurityRequirements[method]?.[path] ?? defaultSecurityRequirements,
        ...(overrides ? { overrides } : {}),
        throwOnStatusError,
      });
      const responseFormat = endpointResponseFormats[method]?.[path] ?? "json";
      let data =
        responseFormat === "sse"
          ? (response.body ?? null)
          : await (this.fetcher.parseResponseData ?? this.defaultParseResponseData)(response);
      const shouldValidateOutput = validateSide === "output" || validateSide === "both";
      if (
        shouldValidateOutput &&
        responseFormat !== "sse" &&
        (response.ok || !(errorStatusCodes as readonly number[]).includes(response.status)) &&
        endpointSchema?.responses
      ) {
        const responseSchema =
          endpointSchema.responses[String(response.status)] ??
          endpointSchema.responses[String(Math.floor(response.status / 100)) + "xx"] ??
          endpointSchema.responses[String(Math.floor(response.status / 100)) + "XX"] ??
          endpointSchema.responses["default"];
        if (responseSchema) {
          data = await runValidate({
            side: "output",
            method: String(method),
            path: String(path),
            schema: responseSchema,
            value: data,
            ...(this.onValidate ? { onValidate: this.onValidate } : {}),
          });
        }
      }
      const typedResponse = Object.assign(response, {
        data: data,
        json: () => Promise.resolve(data),
      }) as SafeApiResponse<TEndpoint>;

      if (throwOnStatusError && (errorStatusCodes as readonly number[]).includes(response.status)) {
        throw new TypedStatusError(typedResponse as TypedErrorResponse<unknown, ErrorStatusCode, unknown>);
      }

      return withResponse ? typedResponse : data;
    })();
  }
  // </ApiClient.request>
}

export function createApiClient(
  fetcher: Fetcher,
  baseUrl?: string,
  options?: { validate?: ValidateSide; onValidate?: OnValidate },
) {
  return new ApiClient(fetcher, options).setBaseUrl(baseUrl ?? "");
}

/**
 Example usage:
 const api = createApiClient((method, url, params) =>
   fetch(url, { method, body: JSON.stringify(params) }).then((res) => res.json()),
 );
 api.get("/users").then((users) => console.log(users));
 api.post("/users", { body: { name: "John" } }).then((user) => console.log(user));
 api.put("/users/:id", { path: { id: 1 }, body: { name: "John" } }).then((user) => console.log(user));

 // With error handling
 const result = await api.get("/users/{id}", { path: { id: "123" }, withResponse: true });
 if (result.ok) {
   // Access data directly
   const user = result.data;
   console.log(user);

   // Or use the json() method for compatibility
   const userFromJson = await result.json();
   console.log(userFromJson);
 } else {
   const error = result.data;
   console.error(`Error ${result.status}:`, error);
 }
*/

// </ApiClient>
