import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { IMultiPolygon } from '@/common/interfaces/geometry.interface';
import { boundaryLocation } from './boundary-location';

describe('boundaryLocation', () => {
  it('averages unique ring vertices and ignores repeated closing positions', () => {
    const geometry: IMultiPolygon = {
      type: 'MultiPolygon',
      coordinates: [
        [
          [
            [0, 0],
            [2, 0],
            [2, 2],
            [0, 2],
            [0, 0],
          ],
        ],
      ],
    };

    assert.deepEqual(boundaryLocation(geometry), {
      type: 'Point',
      coordinates: [1, 1],
    });
  });

  it('throws when the geometry contains no vertices', () => {
    const geometry: IMultiPolygon = {
      type: 'MultiPolygon',
      coordinates: [[]],
    };

    assert.throws(
      () => boundaryLocation(geometry),
      /Boundary geometry has no points/,
    );
  });
});
