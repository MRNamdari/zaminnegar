import { api } from '@/app/_lib/api.client';
import type { OwnerParcelShare } from './owners-forms/OwnerParcelsStep';

export async function saveOwnerParcelShares(
  ownerId: string,
  initialShares: OwnerParcelShare[],
  shares: OwnerParcelShare[],
) {
  const initialByParcelId = new Map(
    initialShares.map((share) => [share.parcelId, share]),
  );
  const updatedByParcelId = new Map(
    shares.map((share) => [share.parcelId, share]),
  );

  for (const parcelId of initialByParcelId.keys()) {
    if (!updatedByParcelId.has(parcelId)) {
      await api.client.delete('/parcels/{id}/owners/{ownerId}', {
        path: { id: parcelId, ownerId },
      });
    }
  }

  const changedShares = shares
    .map((share) => ({
      share,
      initial: initialByParcelId.get(share.parcelId),
    }))
    .filter(
      (
        entry,
      ): entry is {
        share: OwnerParcelShare;
        initial: OwnerParcelShare;
      } =>
        entry.initial !== undefined &&
        Math.round(entry.initial.sharePct * 10000) !==
          Math.round(entry.share.sharePct * 10000),
    )
    .sort(
      (left, right) =>
        Number(left.share.sharePct > left.initial.sharePct) -
        Number(right.share.sharePct > right.initial.sharePct),
    );

  for (const { share } of changedShares) {
    await api.client.patch('/parcels/{id}/owners/{ownerId}', {
      path: { id: share.parcelId, ownerId },
      body: { sharePct: share.sharePct },
    });
  }

  for (const share of shares) {
    if (!initialByParcelId.has(share.parcelId)) {
      await api.client.post('/parcels/{id}/owners', {
        path: { id: share.parcelId },
        body: { ownerId, sharePct: share.sharePct },
      });
    }
  }
}
