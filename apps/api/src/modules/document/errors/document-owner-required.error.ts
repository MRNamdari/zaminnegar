import { UnprocessableEntityException } from '@nestjs/common';

export class DocumentOwnerRequiredError extends UnprocessableEntityException {
  constructor(projectId: string) {
    super({
      code: 'DOCUMENT_OWNER_REQUIRED',
      message: `You have no owner record in project ${projectId}; pass the ownerId the document is for`,
    });
  }
}
