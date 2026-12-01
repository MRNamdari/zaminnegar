import { api } from '@/app/_lib/api.client';
import type { ParcelOwnershipShare } from './ParcelOwnershipEditor';

export async function saveParcelOwnerships(
  parcelId: string,
  initialOwnerships: ParcelOwnershipShare[],
  ownerships: ParcelOwnershipShare[],
) {
  const initialByOwnerId = new Map(
    initialOwnerships.map((ownership) => [ownership.ownerId, ownership]),
  );
  const updatedByOwnerId = new Map(
    ownerships.map((ownership) => [ownership.ownerId, ownership]),
  );

  for (const ownerId of initialByOwnerId.keys()) {
    if (!updatedByOwnerId.has(ownerId)) {
      await api.client.delete('/parcels/{id}/owners/{ownerId}', {
        path: { id: parcelId, ownerId },
      });
    }
  }

  const changes = ownerships
    .map((ownership) => ({
      ownership,
      initial: initialByOwnerId.get(ownership.ownerId),
    }))
    .filter(
      (
        entry,
      ): entry is {
        ownership: ParcelOwnershipShare;
        initial: ParcelOwnershipShare;
      } =>
        entry.initial !== undefined &&
        Math.round(entry.initial.sharePct * 10000) !==
          Math.round(entry.ownership.sharePct * 10000),
    )
    .sort(
      (left, right) =>
        Number(left.ownership.sharePct > left.initial.sharePct) -
        Number(right.ownership.sharePct > right.initial.sharePct),
    );

  for (const { ownership } of changes) {
    await api.client.patch('/parcels/{id}/owners/{ownerId}', {
      path: { id: parcelId, ownerId: ownership.ownerId },
      body: { sharePct: ownership.sharePct },
    });
  }

  for (const ownership of ownerships) {
    if (!initialByOwnerId.has(ownership.ownerId)) {
      await api.client.post('/parcels/{id}/owners', {
        path: { id: parcelId },
        body: ownership,
      });
    }
  }
}
