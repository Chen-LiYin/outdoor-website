declare module "leaflet-gpx" {
  import * as L from "leaflet";

  namespace L {
    class GPX extends L.TileLayer {
      constructor(url: string, options?: any);

      on(event: string, callback: (event: L.LeafletEvent) => void): this;
    }
  }

  export = L.GPX;
}
