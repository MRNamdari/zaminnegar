import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { DataSource } from 'typeorm';
import { DocumentStatus } from '@/common/enums/document-status.enum';
import { ProjectMismatchError } from '@/common/errors/project-mismatch.error';
import { AccessPolicyService, projectAttributes } from '../../auth/abilities/access-policy.service';
import type { Principal } from '../../auth/auth.types';
import { Action, Resource } from '../../auth/permissions';
import { OwnerNotFoundError } from '../../owner/errors/owner-not-found.error';
import { OwnerRepository } from '../../owner/repositories/owner.repository';
import { OwnershipNotFoundError } from '../../parcel/errors/ownership-not-found.error';
import { ParcelNotFoundError } from '../../parcel/errors/parcel-not-found.error';
import { ParcelOwnershipRepository } from '../../parcel/repositories/parcel-ownership.repository';
import { ParcelRepository } from '../../parcel/repositories/parcel.repository';
import { Document } from '../entities/document.entity';
import { DocumentOwnerRequiredError } from '../errors';
import { DocumentRepository } from '../repositories/document.repository';
import { DocumentStorageService } from '../services/document-storage.service';
import { sha256Hex } from '../utils/document-file';
import { CreateDocumentCommand } from './create-document.command';

@CommandHandler(CreateDocumentCommand)
export class CreateDocumentHandler implements ICommandHandler<CreateDocumentCommand, Document> {
  constructor(
    private readonly dataSource: DataSource,
    private readonly documents: DocumentRepository,
    private readonly parcels: ParcelRepository,
    private readonly ownerships: ParcelOwnershipRepository,
    private readonly owners: OwnerRepository,
    private readonly storage: DocumentStorageService,
    private readonly policy: AccessPolicyService,
  ) {}

  async execute({ actor, parcelId, input }: CreateDocumentCommand): Promise<Document> {
    const parcel = await this.parcels.findById(parcelId);
    if (!parcel) throw new ParcelNotFoundError(parcelId);

    const owner = await this.resolveOwner(actor, parcel.projectId, input.ownerId);
    if (owner.projectId !== parcel.projectId) throw new ProjectMismatchError('owner', owner.id);

    // A new document is pending; whether it is the caller's own is decided by the owner it is for. Checked before the
    // share is looked up, so that a caller who may not act for this owner learns nothing about the owner's shares.
    this.policy.assertCan(actor, Action.create, Resource.document, {
      ...projectAttributes(Resource.document, parcel.projectId, owner.userId === actor.user.id),
      status: DocumentStatus.pending,
    });
    if (!(await this.ownerships.find(parcelId, owner.id))) throw new OwnershipNotFoundError(parcelId, owner.id);

    const remotePath = await this.storage.store({
      data: input.file.buffer,
      extension: input.file.extension,
      mimeType: input.file.mimeType,
    });
    try {
      return await this.dataSource.transaction((manager) =>
        this.documents.save(
          this.documents.build({
            projectId: parcel.projectId,
            parcelId,
            ownerId: owner.id,
            title: input.title,
            description: input.description ?? null,
            status: DocumentStatus.pending,
            fileName: input.file.fileName.slice(0, 255),
            mimeType: input.file.mimeType,
            sizeBytes: input.file.buffer.length,
            contentSha256: sha256Hex(input.file.buffer),
            fileRemotePath: remotePath,
          }),
          manager,
        ),
      );
    } catch (error) {
      await this.storage.discard(remotePath); // no document points to the file: do not leave it behind
      throw error;
    }
  }

  private async resolveOwner(actor: Principal, projectId: string, ownerId?: string) {
    if (ownerId) {
      const owner = await this.owners.findById(ownerId);
      if (!owner) throw new OwnerNotFoundError(ownerId);
      return owner;
    }
    const own = await this.owners.findByUser(projectId, actor.user.id);
    if (!own) throw new DocumentOwnerRequiredError(projectId);
    return own;
  }
}
