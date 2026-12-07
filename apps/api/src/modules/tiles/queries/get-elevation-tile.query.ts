export class GetElevationTileQuery {
  constructor(
    readonly z: number,
    readonly x: number,
    readonly y: number,
  ) {}
}
