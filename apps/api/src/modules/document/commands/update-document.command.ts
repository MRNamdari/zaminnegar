import type { Principal } from '../../auth/auth.types';
import type { UpdateDocumentDto } from '../dto/update-document.dto';

export class UpdateDocumentCommand {
  constructor(
    public readonly actor: Principal,
    public readonly id: string,
    public readonly dto: UpdateDocumentDto,
  ) {}
}
