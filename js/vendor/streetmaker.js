/* Street Maker (https://github.com/mverdier/StreetMaker, wersja 63787cd): oryginalny kod przetwarzania geometrii i stylów.
 * Zmiany: ikony z assets/streetmaker/, bez dwóch ikon na innych licencjach (pieszy, samochód).
 *
 * MIT License
 * 
 * Copyright (c) 2026 Martin Verdier
 * 
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 * 
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 * 
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.

 */
var StreetMaker = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // wejscie.ts
  var wejscie_exports = {};
  __export(wejscie_exports, {
    getMetersPerPixelAtZoom: () => getMetersPerPixelAtZoom,
    getNativeContinuousLineLayerSpec: () => getNativeContinuousLineLayerSpec,
    getNativeDashedLineLayerSpec: () => getNativeDashedLineLayerSpec,
    getNativeDoubleTramRailsLayerSpec: () => getNativeDoubleTramRailsLayerSpec,
    getNativePedestrianCrossingLayerSpec: () => getNativePedestrianCrossingLayerSpec,
    getNativePointLayerSpec: () => getNativePointLayerSpec,
    getNativePolygonLayerSpec: () => getNativePolygonLayerSpec,
    getNativeRoadCenterlineLayerSpec: () => getNativeRoadCenterlineLayerSpec,
    getNativeRoadLayerSpec: () => getNativeRoadLayerSpec,
    getNativeSingleTramRailLeftLayerSpec: () => getNativeSingleTramRailLeftLayerSpec,
    getNativeSingleTramRailRightLayerSpec: () => getNativeSingleTramRailRightLayerSpec,
    getNativeSquareMarkingsLayerSpec: () => getNativeSquareMarkingsLayerSpec,
    getNativeTriangleMarkingsLayerSpec: () => getNativeTriangleMarkingsLayerSpec,
    processGeometryFeatures: () => processGeometryFeatures,
    registerMapIcons: () => registerMapIcons
  });

  // ../StreetMaker/src/utils/UnitConversion.ts
  var DECIMAL_NUMBER_PATTERN = "(\\d*\\.?\\d+)";
  var FEET_MARKER_PATTERN = `(?:'|feet|foot|ft)`;
  var INCHES_MARKER_PATTERN = `(?:"|inches|inch|in)`;
  var FEET_AND_OR_INCHES_REGEX = new RegExp(
    `^(?:${DECIMAL_NUMBER_PATTERN}\\s*${FEET_MARKER_PATTERN}(?:\\s*-?\\s*${DECIMAL_NUMBER_PATTERN}\\s*${INCHES_MARKER_PATTERN}?)?|${DECIMAL_NUMBER_PATTERN}\\s*${INCHES_MARKER_PATTERN})$`
  );

  // ../StreetMaker/src/utils/GeoMath.ts
  function getMetersPerPixelAtZoom(zoom, latitude, tileSize = 512) {
    const EARTH_CIRCUMFERENCE_METERS = 40075016685e-3;
    const latRad = latitude * Math.PI / 180;
    return EARTH_CIRCUMFERENCE_METERS * Math.cos(latRad) / (tileSize * Math.pow(2, zoom));
  }
  function calculateHaversineDistance([lng1, lat1], [lng2, lat2]) {
    const R = 63710088e-1;
    const radLat1 = lat1 * Math.PI / 180;
    const radLat2 = lat2 * Math.PI / 180;
    const deltaLat = (lat2 - lat1) * Math.PI / 180;
    const deltaLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2) + Math.cos(radLat1) * Math.cos(radLat2) * Math.sin(deltaLng / 2) * Math.sin(deltaLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }
  function catmullRomPoint(p0, p1, p2, p3, t) {
    const tt = t * t;
    const ttt = tt * t;
    const x = 0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * tt + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * ttt);
    const y = 0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * tt + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * ttt);
    return [x, y];
  }
  function isVertexSmooth(vertexIndex, defaultSmooth, vertexOverrides) {
    if (!vertexOverrides) return defaultSmooth;
    const entry = vertexOverrides[vertexIndex] ?? vertexOverrides[String(vertexIndex)];
    if (entry && typeof entry.smooth === "boolean") {
      return entry.smooth;
    }
    return defaultSmooth;
  }
  function getVertexWidthOverride(vertexIndex, defaultWidthMeters, vertexOverrides) {
    if (!vertexOverrides) return defaultWidthMeters;
    const entry = vertexOverrides[vertexIndex] ?? vertexOverrides[String(vertexIndex)];
    if (entry && typeof entry.widthMeters === "number" && !Number.isNaN(entry.widthMeters) && entry.widthMeters > 0) {
      return entry.widthMeters;
    }
    return defaultWidthMeters;
  }
  function hasAnyWidthOverride(pointsLength, vertexOverrides) {
    if (!vertexOverrides || pointsLength < 2) return false;
    for (let i = 0; i < pointsLength; i++) {
      const entry = vertexOverrides[i] ?? vertexOverrides[String(i)];
      if (entry && typeof entry.widthMeters === "number" && !Number.isNaN(entry.widthMeters) && entry.widthMeters > 0) {
        return true;
      }
    }
    return false;
  }
  function smoothLineCoordinatesWithOverrides(points, defaultSmooth, vertexOverrides, resolution = 10) {
    if (!points || points.length < 2) {
      return points ? [...points] : [];
    }
    const n = points.length;
    const smoothFlags = points.map((_, idx) => isVertexSmooth(idx, defaultSmooth, vertexOverrides));
    if (smoothFlags.every((s) => !s) || n === 2) {
      return points.map((p) => [...p]);
    }
    const smoothed = [];
    for (let seg = 0; seg < n - 1; seg++) {
      const p1 = points[seg];
      const p2 = points[seg + 1];
      if (!smoothFlags[seg] && !smoothFlags[seg + 1]) {
        if (seg === 0) smoothed.push([...p1]);
        smoothed.push([...p2]);
        continue;
      }
      const p0 = !smoothFlags[seg] || seg === 0 ? p1 : points[seg - 1];
      const p3 = !smoothFlags[seg + 1] || seg + 2 >= n ? p2 : points[seg + 2];
      const startStep = seg === 0 ? 0 : 1;
      for (let j = startStep; j <= resolution; j++) {
        const t = j / resolution;
        smoothed.push(catmullRomPoint(p0, p1, p2, p3, t));
      }
    }
    return smoothed;
  }
  function smoothPolygonRingWithOverrides(ring, defaultSmooth, vertexOverrides, resolution = 10) {
    if (!ring || !Array.isArray(ring) || ring.length < 4) {
      return ring ? [...ring] : [];
    }
    const validPoints = ring.filter(
      (p) => p && Array.isArray(p) && p.length >= 2 && typeof p[0] === "number" && typeof p[1] === "number"
    );
    if (validPoints.length < 3) {
      return [...ring];
    }
    const points = [...validPoints];
    if (points.length > 1 && points[0][0] === points[points.length - 1][0] && points[0][1] === points[points.length - 1][1]) {
      points.pop();
    }
    if (points.length < 3) return [...ring];
    const n = points.length;
    const smoothFlags = points.map((_, idx) => isVertexSmooth(idx, defaultSmooth, vertexOverrides));
    if (smoothFlags.every((s) => !s)) {
      return [...points.map((p) => [...p]), [...points[0]]];
    }
    const smoothed = [];
    for (let i = 0; i < n; i++) {
      const nextIdx = (i + 1) % n;
      const p1 = points[i];
      const p2 = points[nextIdx];
      if (!smoothFlags[i] && !smoothFlags[nextIdx]) {
        if (i === 0) smoothed.push([...p1]);
        smoothed.push([...p2]);
        continue;
      }
      const prevIdx = (i - 1 + n) % n;
      const nextNextIdx = (i + 2) % n;
      const p0 = !smoothFlags[i] ? p1 : points[prevIdx];
      const p3 = !smoothFlags[nextIdx] ? p2 : points[nextNextIdx];
      const startStep = i === 0 ? 0 : 1;
      for (let j = startStep; j <= resolution; j++) {
        const t = j / resolution;
        smoothed.push(catmullRomPoint(p0, p1, p2, p3, t));
      }
    }
    if (smoothed.length > 0) {
      smoothed.push([...smoothed[0]]);
    }
    return smoothed;
  }
  function buildTaperedLinePolygon(controlPoints, defaultWidthMeters, defaultSmooth, vertexOverrides, samplesPerSegment = 12) {
    if (!controlPoints || controlPoints.length < 2) return null;
    const n = controlPoints.length;
    const vertexWidths = controlPoints.map(
      (_, idx) => getVertexWidthOverride(idx, defaultWidthMeters, vertexOverrides)
    );
    const sampledCoords = [];
    const sampledWidths = [];
    const pathCoords = smoothLineCoordinatesWithOverrides(
      controlPoints,
      defaultSmooth,
      vertexOverrides,
      samplesPerSegment
    );
    if (!pathCoords || pathCoords.length < 2) return null;
    const ctrlCumDist = [0];
    for (let i = 1; i < n; i++) {
      ctrlCumDist.push(
        ctrlCumDist[i - 1] + calculateHaversineDistance(
          controlPoints[i - 1],
          controlPoints[i]
        )
      );
    }
    const totalCtrlLen = ctrlCumDist[ctrlCumDist.length - 1];
    const sampleCumDist = [0];
    for (let i = 1; i < pathCoords.length; i++) {
      sampleCumDist.push(
        sampleCumDist[i - 1] + calculateHaversineDistance(
          pathCoords[i - 1],
          pathCoords[i]
        )
      );
    }
    const totalSampleLen = sampleCumDist[sampleCumDist.length - 1];
    for (let i = 0; i < pathCoords.length; i++) {
      sampledCoords.push([pathCoords[i][0], pathCoords[i][1]]);
      let widthAtSample = vertexWidths[0];
      if (totalCtrlLen > 0 && totalSampleLen > 0) {
        const normalizedDist = sampleCumDist[i] / totalSampleLen * totalCtrlLen;
        let segIdx = 0;
        while (segIdx < n - 2 && ctrlCumDist[segIdx + 1] < normalizedDist) {
          segIdx++;
        }
        const segStartDist = ctrlCumDist[segIdx];
        const segEndDist = ctrlCumDist[segIdx + 1];
        const segSpan = Math.max(segEndDist - segStartDist, 1e-9);
        const alpha = Math.min(Math.max((normalizedDist - segStartDist) / segSpan, 0), 1);
        widthAtSample = vertexWidths[segIdx] + (vertexWidths[segIdx + 1] - vertexWidths[segIdx]) * alpha;
      }
      sampledWidths.push(widthAtSample);
    }
    const refLat = sampledCoords.reduce((acc, c) => acc + c[1], 0) / sampledCoords.length;
    const metersPerDegLat = 111320;
    const metersPerDegLng = 111320 * Math.cos(refLat * Math.PI / 180);
    const toMeters = ([lng, lat]) => [
      lng * metersPerDegLng,
      lat * metersPerDegLat
    ];
    const toLngLat = ([mx, my]) => [
      mx / metersPerDegLng,
      my / metersPerDegLat
    ];
    const ptsMeters = sampledCoords.map(toMeters);
    const leftSide = [];
    const rightSide = [];
    for (let i = 0; i < ptsMeters.length; i++) {
      const prev = ptsMeters[Math.max(0, i - 1)];
      const curr = ptsMeters[i];
      const next = ptsMeters[Math.min(ptsMeters.length - 1, i + 1)];
      let tx = next[0] - prev[0];
      let ty = next[1] - prev[1];
      const len = Math.hypot(tx, ty);
      if (len < 1e-9) {
        tx = 1;
        ty = 0;
      } else {
        tx /= len;
        ty /= len;
      }
      const nx = -ty;
      const ny = tx;
      const halfWidth = Math.max(sampledWidths[i], 0.05) * 0.5;
      leftSide.push(toLngLat([curr[0] + nx * halfWidth, curr[1] + ny * halfWidth]));
      rightSide.push(toLngLat([curr[0] - nx * halfWidth, curr[1] - ny * halfWidth]));
    }
    const ring = [
      ...leftSide,
      ...rightSide.reverse(),
      [...leftSide[0]]
    ];
    return ring.length >= 4 ? ring : null;
  }

  // ../StreetMaker/src/utils/GeometryProcessor.ts
  function processGeometryFeatures(geojson, configs) {
    const lineFeatures = [];
    const polygonFeatures = [];
    const pointFeatures = [];
    geojson.features.forEach((feature) => {
      if (!feature.geometry) return;
      const props = feature.properties || {};
      const baseZIndex = props.zIndex ?? 50;
      if (feature.geometry.type === "LineString") {
        const isActivelyDrawing = !props.createdAt || props.extendingEnd;
        const effectiveProps = isActivelyDrawing ? {
          ...props,
          infrastructureType: configs.activeConfig.infrastructureType,
          color: configs.activeConfig.color,
          widthMeters: configs.activeConfig.widthMeters,
          isDouble: configs.activeConfig.isDouble,
          smooth: configs.activeConfig.smooth,
          zIndex: baseZIndex
        } : {
          ...props,
          zIndex: baseZIndex
        };
        const shouldSmooth = effectiveProps.smooth ?? true;
        const defaultWidth = typeof effectiveProps.widthMeters === "number" ? effectiveProps.widthMeters : configs.activeConfig.widthMeters;
        const vertexOverrides = effectiveProps.vertexOverrides;
        const rawCoords = feature.geometry.coordinates;
        if (!isActivelyDrawing && hasAnyWidthOverride(rawCoords.length, vertexOverrides)) {
          const taperedRing = buildTaperedLinePolygon(
            rawCoords,
            defaultWidth,
            shouldSmooth,
            vertexOverrides,
            12
          );
          if (taperedRing) {
            polygonFeatures.push({
              ...feature,
              properties: {
                ...effectiveProps,
                fillOpacity: effectiveProps.fillOpacity ?? 1
              },
              geometry: {
                type: "Polygon",
                coordinates: [taperedRing]
              }
            });
            if (effectiveProps.isDouble) {
              const centerlineCoords = smoothLineCoordinatesWithOverrides(
                rawCoords,
                shouldSmooth,
                vertexOverrides,
                12
              );
              lineFeatures.push({
                ...feature,
                properties: {
                  ...effectiveProps,
                  _taperedCenterlineOnly: true
                },
                geometry: {
                  ...feature.geometry,
                  coordinates: centerlineCoords
                }
              });
            }
            return;
          }
        }
        const processedCoordinates = smoothLineCoordinatesWithOverrides(
          rawCoords,
          shouldSmooth,
          vertexOverrides,
          12
        );
        lineFeatures.push({
          ...feature,
          properties: effectiveProps,
          geometry: {
            ...feature.geometry,
            coordinates: processedCoordinates
          }
        });
      } else if (feature.geometry.type === "Polygon") {
        if (!feature.geometry.coordinates || !Array.isArray(feature.geometry.coordinates)) {
          return;
        }
        const isActivelyDrawing = !props.createdAt;
        const effectiveProps = isActivelyDrawing ? {
          ...props,
          infrastructureType: configs.activePolygonConfig.infrastructureType,
          color: configs.activePolygonConfig.color,
          smooth: configs.activePolygonConfig.smooth,
          fillOpacity: 0.6,
          zIndex: baseZIndex
        } : {
          ...props,
          zIndex: baseZIndex
        };
        const shouldSmooth = effectiveProps.smooth ?? false;
        const vertexOverrides = effectiveProps.vertexOverrides;
        const processedCoordinates = feature.geometry.coordinates.map((ring) => {
          if (!ring || !Array.isArray(ring)) return [];
          return shouldSmooth ? smoothPolygonRingWithOverrides(ring, shouldSmooth, vertexOverrides, 12) : ring;
        }).filter(
          (ring) => Array.isArray(ring) && ring.length >= (configs.polygonSmoothingEnabled ? 4 : 3)
        );
        if (processedCoordinates.length > 0) {
          polygonFeatures.push({
            ...feature,
            properties: effectiveProps,
            geometry: {
              ...feature.geometry,
              coordinates: processedCoordinates
            }
          });
        }
      } else if (feature.geometry.type === "Point") {
        const isActivelyDrawing = !props.createdAt;
        let resolvedIconName = props.iconName || "";
        if (!isActivelyDrawing) {
          if (props.infrastructureType === "arrow_left") {
            resolvedIconName = "arrow-left-icon";
          } else if (props.infrastructureType === "arrow_right") {
            resolvedIconName = "arrow-right-icon";
          } else if (props.infrastructureType === "arrow_forward") {
            resolvedIconName = "arrow-forward-icon";
          } else if (props.infrastructureType === "bus_label") {
            resolvedIconName = "";
          }
        }
        const effectiveProps = isActivelyDrawing ? {
          ...props,
          infrastructureType: configs.activeSinglePointConfig.infrastructureType,
          color: configs.activeSinglePointConfig.color,
          widthMeters: configs.activeSinglePointConfig.widthMeters,
          rotation: configs.activeSinglePointConfig.rotation,
          iconName: configs.activeSinglePointConfig.iconName,
          zIndex: baseZIndex
        } : {
          ...props,
          iconName: resolvedIconName,
          zIndex: baseZIndex
        };
        pointFeatures.push({ ...feature, properties: effectiveProps });
      }
    });
    return { lineFeatures, polygonFeatures, pointFeatures };
  }

  // ../StreetMaker/src/utils/IconGenerator.ts
  var POINT_SVG_PATHS = {
    arrow_left: "assets/streetmaker/road_marking_left.svg",
    arrow_forward: "assets/streetmaker/road_marking_forward.svg",
    arrow_right: "assets/streetmaker/road_marking_right.svg",
    bicycle_logo: "assets/streetmaker/bicycle_logo_svgrepo.svg",
    speed_bump_marking: "assets/streetmaker/speed_bump_marking.svg",
    traffic_light: "assets/streetmaker/traffic_light_wikimedia.svg",
    yield_sign: "assets/streetmaker/yield_sign.svg",
    no_entry_sign: "assets/streetmaker/no_entry_sign.svg",
    stop_sign: "assets/streetmaker/stop_sign.svg",
    tree: "assets/streetmaker/tree.svg",
    planter: "assets/streetmaker/planter.svg",
    bus_shelter: "assets/streetmaker/bus_shelter.svg",
    bicycle_racks: "assets/streetmaker/bicycle_racks.svg",
    underground_bin: "assets/streetmaker/underground_bin.svg",
    bench: "assets/streetmaker/bench.svg",
    bollard: "assets/streetmaker/bollard.svg",
    retractable_bollard: "assets/streetmaker/retractable_bollard.svg",
    bus: "assets/streetmaker/bus.svg"
  };
  var POINT_ICON_NAMES = {
    arrow_left: "arrow-left-icon",
    arrow_forward: "arrow-forward-icon",
    arrow_right: "arrow-right-icon",
    bicycle_logo: "bicycle-logo-icon",
    speed_bump_marking: "speed-bump-marking-icon",
    pedestrian_marking: "pedestrian-marking-icon",
    traffic_light: "traffic-light-icon",
    yield_sign: "yield-sign-icon",
    no_entry_sign: "no-entry-sign-icon",
    stop_sign: "stop-sign-icon",
    tree: "tree-icon",
    planter: "planter-icon",
    bus_shelter: "bus-shelter-icon",
    bicycle_racks: "bicycle-racks-icon",
    underground_bin: "underground-bin-icon",
    bench: "bench-icon",
    bollard: "bollard-icon",
    retractable_bollard: "retractable-bollard-icon",
    bus: "bus-icon",
    car: "car-icon"
  };
  function registerMapIcons(map) {
    for (const [type, path] of Object.entries(POINT_SVG_PATHS)) {
      const iconName = POINT_ICON_NAMES[type];
      if (iconName) {
        registerSvgIcon(map, iconName, path);
      }
    }
    const canvas = document.createElement("canvas");
    canvas.width = 34;
    canvas.height = 32;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.clearRect(0, 0, 34, 32);
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.moveTo(17, 2);
      ctx.lineTo(29, 30);
      ctx.lineTo(5, 30);
      ctx.closePath();
      ctx.fill();
      map.addImage("triangle-markings-pattern", ctx.getImageData(0, 0, 34, 32), { pixelRatio: 2 });
    }
  }
  function registerSvgIcon(map, iconName, iconPath) {
    if (map.hasImage(iconName)) return;
    const img = new Image();
    img.src = iconPath;
    img.onload = () => {
      if (map.hasImage(iconName)) return;
      img.src = iconPath;
      img.onload = () => {
        if (map.hasImage(iconName)) return;
        map.addImage(iconName, img);
      };
    };
  }

  // ../StreetMaker/src/map/styles/RoadLineStyles.ts
  function getNativeRoadLayerSpec(pxPerMeterZoom20) {
    const dynamicWidth = [
      "coalesce",
      ["get", "widthMeters"],
      [
        "case",
        ["all", ["==", ["get", "infrastructureType"], "tram_tracks"], ["==", ["get", "isDouble"], true]],
        6.13,
        ["==", ["get", "infrastructureType"], "tram_tracks"],
        3.065,
        1.8
      ]
    ];
    return {
      id: "roads-native-layer",
      type: "line",
      source: "roads-source",
      filter: [
        "all",
        ["!=", ["coalesce", ["get", "infrastructureType"], "bicycle_path"], "pedestrian_crossing"],
        ["!=", ["coalesce", ["get", "infrastructureType"], "bicycle_path"], "square_markings"],
        ["!=", ["coalesce", ["get", "infrastructureType"], "bicycle_path"], "continuous_line"],
        ["!=", ["coalesce", ["get", "infrastructureType"], "bicycle_path"], "triangle_markings"],
        ["!=", ["coalesce", ["get", "infrastructureType"], "bicycle_path"], "dashed_line"],
        ["!=", ["coalesce", ["get", "_taperedCenterlineOnly"], false], true]
      ],
      layout: {
        "line-cap": "round",
        "line-join": "round",
        "line-sort-key": ["coalesce", ["get", "zIndex"], 50]
      },
      paint: {
        "line-color": [
          "case",
          ["==", ["get", "infrastructureType"], "tram_tracks"],
          ["coalesce", ["get", "color"], "#948D79"],
          ["coalesce", ["get", "color"], "#B85D4D"]
        ],
        "line-width": [
          "interpolate",
          ["exponential", 2],
          ["zoom"],
          10,
          ["max", 1, ["/", ["*", dynamicWidth, pxPerMeterZoom20], Math.pow(2, 10)]],
          20,
          ["*", dynamicWidth, pxPerMeterZoom20],
          24,
          ["*", dynamicWidth, pxPerMeterZoom20, 16]
        ],
        "line-opacity": 1
      }
    };
  }
  function getNativeRoadCenterlineLayerSpec(pxPerMeterZoom20) {
    const centerPxPerMeter = Math.min(Math.max(pxPerMeterZoom20 * 0.1, 0.1), 0.5);
    return {
      id: "roads-native-centerline-layer",
      type: "line",
      source: "roads-source",
      filter: [
        "all",
        ["==", ["get", "isDouble"], true],
        ["!=", ["coalesce", ["get", "infrastructureType"], "bicycle_path"], "tram_tracks"]
      ],
      layout: {
        "line-cap": "butt",
        "line-join": "round",
        "line-sort-key": ["coalesce", ["get", "zIndex"], 50]
      },
      paint: {
        "line-color": "#ffffff",
        "line-width": [
          "interpolate",
          ["exponential", 2],
          ["zoom"],
          10,
          ["max", 0.5, ["/", ["*", ["coalesce", ["get", "widthMeters"], 1.8], centerPxPerMeter], Math.pow(2, 10)]],
          20,
          ["*", ["coalesce", ["get", "widthMeters"], 1.8], centerPxPerMeter],
          24,
          ["*", ["coalesce", ["get", "widthMeters"], 1.8], centerPxPerMeter, 16]
        ],
        "line-dasharray": [2, 2]
      }
    };
  }
  function getNativePedestrianCrossingLayerSpec(pxPerMeterZoom20, defaultWidthMeters = 1.8) {
    const stripMeters = 0.2;
    const safeWidth = Math.max(0.1, defaultWidthMeters);
    const dashRatio = Number((stripMeters / safeWidth).toFixed(4));
    return {
      id: "roads-native-crossing-layer",
      type: "line",
      source: "roads-source",
      filter: ["==", ["coalesce", ["get", "infrastructureType"], "bicycle_path"], "pedestrian_crossing"],
      layout: {
        "line-cap": "butt",
        "line-join": "miter",
        "line-sort-key": ["coalesce", ["get", "zIndex"], 50]
      },
      paint: {
        "line-color": ["coalesce", ["get", "color"], "#ffffff"],
        "line-width": [
          "interpolate",
          ["exponential", 2],
          ["zoom"],
          10,
          ["max", 1, ["/", ["*", ["coalesce", ["get", "widthMeters"], 1.8], pxPerMeterZoom20], Math.pow(2, 10)]],
          20,
          ["*", ["coalesce", ["get", "widthMeters"], 1.8], pxPerMeterZoom20],
          24,
          ["*", ["coalesce", ["get", "widthMeters"], 1.8], pxPerMeterZoom20, 16]
        ],
        "line-dasharray": [dashRatio, dashRatio],
        "line-opacity": 1
      }
    };
  }
  function getNativeSquareMarkingsLayerSpec(pxPerMeterZoom20) {
    return {
      id: "roads-native-square-markings-layer",
      type: "line",
      source: "roads-source",
      filter: ["==", ["coalesce", ["get", "infrastructureType"], "bicycle_path"], "square_markings"],
      layout: {
        "line-cap": "butt",
        "line-join": "miter",
        "line-sort-key": ["coalesce", ["get", "zIndex"], 50]
      },
      paint: {
        "line-color": ["coalesce", ["get", "color"], "#ffffff"],
        "line-width": [
          "interpolate",
          ["exponential", 2],
          ["zoom"],
          10,
          ["max", 1, ["/", ["*", ["coalesce", ["get", "widthMeters"], 0.3], pxPerMeterZoom20], Math.pow(2, 10)]],
          20,
          ["*", ["coalesce", ["get", "widthMeters"], 0.3], pxPerMeterZoom20],
          24,
          ["*", ["coalesce", ["get", "widthMeters"], 0.3], pxPerMeterZoom20, 16]
        ],
        "line-dasharray": [1, 1],
        "line-opacity": 1
      }
    };
  }
  function getNativeContinuousLineLayerSpec(pxPerMeterZoom20) {
    return {
      id: "roads-native-continuous-line-layer",
      type: "line",
      source: "roads-source",
      filter: ["==", ["coalesce", ["get", "infrastructureType"], "bicycle_path"], "continuous_line"],
      layout: {
        "line-cap": "butt",
        "line-join": "miter",
        "line-sort-key": ["coalesce", ["get", "zIndex"], 50]
      },
      paint: {
        "line-color": ["coalesce", ["get", "color"], "#ffffff"],
        "line-width": [
          "interpolate",
          ["exponential", 2],
          ["zoom"],
          10,
          ["max", 1, ["/", ["*", ["coalesce", ["get", "widthMeters"], 0.4], pxPerMeterZoom20], Math.pow(2, 10)]],
          20,
          ["*", ["coalesce", ["get", "widthMeters"], 0.4], pxPerMeterZoom20],
          24,
          ["*", ["coalesce", ["get", "widthMeters"], 0.3], pxPerMeterZoom20, 16]
        ],
        "line-opacity": 1
      }
    };
  }
  function getNativeTriangleMarkingsLayerSpec(pxPerMeterZoom20) {
    return {
      id: "roads-native-markings-triangle-layer",
      type: "line",
      source: "roads-source",
      filter: ["==", ["coalesce", ["get", "infrastructureType"], "bicycle_path"], "triangle_markings"],
      layout: {
        "line-cap": "butt",
        "line-join": "miter",
        "line-sort-key": ["coalesce", ["get", "zIndex"], 50]
      },
      paint: {
        "line-width": [
          "interpolate",
          ["exponential", 2],
          ["zoom"],
          10,
          ["max", 2, ["/", ["*", ["coalesce", ["get", "widthMeters"], 0.4], pxPerMeterZoom20], Math.pow(2, 10)]],
          20,
          ["*", ["coalesce", ["get", "widthMeters"], 0.4], pxPerMeterZoom20],
          24,
          ["*", ["coalesce", ["get", "widthMeters"], 0.3], pxPerMeterZoom20, 16]
        ],
        "line-pattern": "triangle-markings-pattern",
        "line-opacity": 1
      }
    };
  }
  function getNativeDashedLineLayerSpec(pxPerMeterZoom20) {
    return {
      id: "roads-native-dashed-line-layer",
      type: "line",
      source: "roads-source",
      filter: ["==", ["coalesce", ["get", "infrastructureType"], "bicycle_path"], "dashed_line"],
      layout: {
        "line-cap": "butt",
        "line-join": "miter",
        "line-sort-key": ["coalesce", ["get", "zIndex"], 50]
      },
      paint: {
        "line-color": ["coalesce", ["get", "color"], "#ffffff"],
        "line-width": [
          "interpolate",
          ["exponential", 2],
          ["zoom"],
          10,
          ["max", 1, ["/", ["*", ["coalesce", ["get", "widthMeters"], 0.4], pxPerMeterZoom20], Math.pow(2, 10)]],
          20,
          ["*", ["coalesce", ["get", "widthMeters"], 0.4], pxPerMeterZoom20],
          24,
          ["*", ["coalesce", ["get", "widthMeters"], 0.3], pxPerMeterZoom20, 16]
        ],
        "line-dasharray": [2, 2],
        "line-opacity": 1
      }
    };
  }
  function getNativeSingleTramRailLeftLayerSpec(pxPerMeterZoom20) {
    return {
      id: "roads-native-single-tram-rail-left-layer",
      type: "line",
      source: "roads-source",
      filter: ["all", ["==", ["coalesce", ["get", "infrastructureType"], "bicycle_path"], "tram_tracks"], ["!=", ["get", "isDouble"], true]],
      layout: { "line-cap": "butt", "line-join": "round", "line-sort-key": ["coalesce", ["get", "zIndex"], 50] },
      paint: {
        "line-color": "#595959",
        "line-width": ["interpolate", ["exponential", 2], ["zoom"], 10, 0.5, 20, 0.12 * pxPerMeterZoom20, 24, 0.12 * pxPerMeterZoom20 * 16],
        "line-offset": getMeterOffsetExpression(-0.7175, pxPerMeterZoom20),
        "line-opacity": 1
      }
    };
  }
  function getNativeSingleTramRailRightLayerSpec(pxPerMeterZoom20) {
    return {
      id: "roads-native-single-tram-rail-right-layer",
      type: "line",
      source: "roads-source",
      filter: ["all", ["==", ["coalesce", ["get", "infrastructureType"], "bicycle_path"], "tram_tracks"], ["!=", ["get", "isDouble"], true]],
      layout: { "line-cap": "butt", "line-join": "round", "line-sort-key": ["coalesce", ["get", "zIndex"], 50] },
      paint: {
        "line-color": "#595959",
        "line-width": ["interpolate", ["exponential", 2], ["zoom"], 10, 0.5, 20, 0.12 * pxPerMeterZoom20, 24, 0.12 * pxPerMeterZoom20 * 16],
        "line-offset": getMeterOffsetExpression(0.7175, pxPerMeterZoom20),
        "line-opacity": 1
      }
    };
  }
  function getNativeDoubleTramRailsLayerSpec(pxPerMeterZoom20) {
    const railOffsets = [-2.25, -0.815, 0.815, 2.25];
    return railOffsets.map((offset, index) => ({
      id: `roads-native-double-tram-rail-${index}`,
      type: "line",
      source: "roads-source",
      filter: ["all", ["==", ["coalesce", ["get", "infrastructureType"], "bicycle_path"], "tram_tracks"], ["==", ["get", "isDouble"], true]],
      layout: { "line-cap": "butt", "line-join": "round", "line-sort-key": ["coalesce", ["get", "zIndex"], 50] },
      paint: {
        "line-color": "#595959",
        "line-width": ["interpolate", ["exponential", 2], ["zoom"], 10, 0.5, 20, 0.12 * pxPerMeterZoom20, 24, 0.12 * pxPerMeterZoom20 * 16],
        "line-offset": getMeterOffsetExpression(offset, pxPerMeterZoom20),
        "line-opacity": 1
      }
    }));
  }
  function getMeterOffsetExpression(offsetMeters, pxPerMeterZoom20) {
    return [
      "interpolate",
      ["exponential", 2],
      ["zoom"],
      10,
      ["/", ["*", offsetMeters * pxPerMeterZoom20, 1], Math.pow(2, 10)],
      20,
      offsetMeters * pxPerMeterZoom20,
      24,
      offsetMeters * pxPerMeterZoom20 * 16
    ];
  }

  // ../StreetMaker/src/map/styles/PolygonStyles.ts
  function getNativePolygonLayerSpec() {
    return {
      id: "polygons-native-layer",
      type: "fill",
      source: "polygons-source",
      layout: {
        "fill-sort-key": ["coalesce", ["get", "zIndex"], 50]
      },
      paint: {
        "fill-color": ["coalesce", ["get", "color"], "#A39887"],
        "fill-opacity": ["coalesce", ["get", "fillOpacity"], 1],
        "fill-outline-color": ["coalesce", ["get", "color"], "#A39887"]
      }
    };
  }

  // ../StreetMaker/src/map/styles/PointStyles.ts
  function getNativePointLayerSpec(pxPerMeterZoom20) {
    const isLargeSprite = [
      "any",
      ["==", ["get", "infrastructureType"], "traffic_light"],
      ["==", ["get", "infrastructureType"], "car"],
      ["==", ["get", "infrastructureType"], "tree"],
      ["==", ["get", "infrastructureType"], "bus"]
    ];
    const divisorExpr = [
      "case",
      ["==", ["get", "infrastructureType"], "arrow_left"],
      240,
      ["==", ["get", "infrastructureType"], "arrow_forward"],
      200,
      ["==", ["get", "infrastructureType"], "arrow_right"],
      240,
      ["==", ["get", "infrastructureType"], "bicycle_logo"],
      800,
      ["==", ["get", "infrastructureType"], "no_entry_sign"],
      800,
      ["==", ["get", "infrastructureType"], "speed_bump_marking"],
      300,
      ["==", ["get", "infrastructureType"], "pedestrian_marking"],
      800,
      ["==", ["get", "infrastructureType"], "planter"],
      160,
      ["==", ["get", "infrastructureType"], "yield_sign"],
      200,
      ["==", ["get", "infrastructureType"], "stop_sign"],
      200,
      ["==", ["get", "infrastructureType"], "bus_shelter"],
      200,
      ["==", ["get", "infrastructureType"], "bicycle_racks"],
      184,
      ["==", ["get", "infrastructureType"], "underground_bin"],
      100,
      ["==", ["get", "infrastructureType"], "bench"],
      200,
      ["==", ["get", "infrastructureType"], "bollard"],
      80,
      ["==", ["get", "infrastructureType"], "retractable_bollard"],
      80,
      ["==", ["get", "infrastructureType"], "bus"],
      280,
      isLargeSprite,
      330,
      32
    ];
    const minScaleZoom10Expr = [
      "case",
      ["==", ["get", "infrastructureType"], "arrow_left"],
      2e-4,
      ["==", ["get", "infrastructureType"], "arrow_forward"],
      2e-4,
      ["==", ["get", "infrastructureType"], "arrow_right"],
      2e-4,
      ["==", ["get", "infrastructureType"], "bicycle_logo"],
      2e-4,
      ["==", ["get", "infrastructureType"], "speed_bump_marking"],
      5e-3,
      ["==", ["get", "infrastructureType"], "pedestrian_marking"],
      2e-4,
      ["==", ["get", "infrastructureType"], "planter"],
      5e-3,
      ["==", ["get", "infrastructureType"], "yield_sign"],
      5e-3,
      ["==", ["get", "infrastructureType"], "no_entry_sign"],
      1e-3,
      ["==", ["get", "infrastructureType"], "stop_sign"],
      5e-3,
      ["==", ["get", "infrastructureType"], "bus_shelter"],
      5e-3,
      ["==", ["get", "infrastructureType"], "bicycle_racks"],
      5e-3,
      ["==", ["get", "infrastructureType"], "underground_bin"],
      5e-3,
      ["==", ["get", "infrastructureType"], "bench"],
      5e-3,
      ["==", ["get", "infrastructureType"], "bollard"],
      5e-3,
      ["==", ["get", "infrastructureType"], "retractable_bollard"],
      5e-3,
      ["==", ["get", "infrastructureType"], "bus"],
      5e-3,
      isLargeSprite,
      5e-3,
      0.05
    ];
    const widthMetersExpr = ["coalesce", ["get", "widthMeters"], 1.5];
    const scaleExpression = [
      "interpolate",
      ["exponential", 2],
      ["zoom"],
      10,
      [
        "max",
        minScaleZoom10Expr,
        [
          "/",
          ["/", ["*", widthMetersExpr, pxPerMeterZoom20], divisorExpr],
          Math.pow(2, 10)
        ]
      ],
      20,
      [
        "/",
        ["*", widthMetersExpr, pxPerMeterZoom20],
        divisorExpr
      ],
      24,
      [
        "/",
        ["*", ["*", widthMetersExpr, pxPerMeterZoom20], 16],
        divisorExpr
      ]
    ];
    const textSizeExpression = [
      "interpolate",
      ["exponential", 2],
      ["zoom"],
      10,
      [
        "min",
        255,
        ["max", 2, ["/", ["/", ["*", widthMetersExpr, pxPerMeterZoom20], 1.75], Math.pow(2, 10)]]
      ],
      20,
      [
        "min",
        255,
        ["/", ["*", widthMetersExpr, pxPerMeterZoom20], 1.75]
      ],
      24,
      [
        "min",
        255,
        ["/", ["*", ["*", widthMetersExpr, pxPerMeterZoom20], 16], 1.75]
      ]
    ];
    return {
      id: "single-points-native-layer",
      type: "symbol",
      source: "single-points-source",
      layout: {
        // Icon properties
        "icon-image": [
          "case",
          ["==", ["get", "infrastructureType"], "arrow_left"],
          "arrow-left-icon",
          ["==", ["get", "infrastructureType"], "arrow_forward"],
          "arrow-forward-icon",
          ["==", ["get", "infrastructureType"], "arrow_right"],
          "arrow-right-icon",
          ["==", ["get", "infrastructureType"], "bus_label"],
          "",
          ["==", ["get", "infrastructureType"], "bicycle_logo"],
          "bicycle-logo-icon",
          ["==", ["get", "infrastructureType"], "speed_bump_marking"],
          "speed-bump-marking-icon",
          ["==", ["get", "infrastructureType"], "pedestrian_marking"],
          "pedestrian-marking-icon",
          ["==", ["get", "infrastructureType"], "traffic_light"],
          "traffic-light-icon",
          ["==", ["get", "infrastructureType"], "yield_sign"],
          "yield-sign-icon",
          ["==", ["get", "infrastructureType"], "no_entry_sign"],
          "no-entry-sign-icon",
          ["==", ["get", "infrastructureType"], "stop_sign"],
          "stop-sign-icon",
          ["==", ["get", "infrastructureType"], "tree"],
          "tree-icon",
          ["==", ["get", "infrastructureType"], "planter"],
          "planter-icon",
          ["==", ["get", "infrastructureType"], "bus_shelter"],
          "bus-shelter-icon",
          ["==", ["get", "infrastructureType"], "bicycle_racks"],
          "bicycle-racks-icon",
          ["==", ["get", "infrastructureType"], "underground_bin"],
          "underground-bin-icon",
          ["==", ["get", "infrastructureType"], "bench"],
          "bench-icon",
          ["==", ["get", "infrastructureType"], "bollard"],
          "bollard-icon",
          ["==", ["get", "infrastructureType"], "retractable_bollard"],
          "retractable-bollard-icon",
          ["==", ["get", "infrastructureType"], "bus"],
          "bus-icon",
          ["==", ["get", "infrastructureType"], "car"],
          "car-icon",
          ["coalesce", ["get", "iconName"], ""]
        ],
        "icon-size": scaleExpression,
        "icon-rotate": ["coalesce", ["get", "rotation"], 0],
        "icon-rotation-alignment": "map",
        "icon-allow-overlap": true,
        "icon-optional": true,
        // Text properties for text labels (like bus labels)
        "text-field": [
          "case",
          ["==", ["get", "infrastructureType"], "bus_label"],
          "BUS",
          ""
        ],
        "text-font": ["Open Sans Semibold"],
        "text-size": textSizeExpression,
        "text-rotate": ["coalesce", ["get", "rotation"], 0],
        "text-rotation-alignment": "map",
        "text-allow-overlap": true,
        "text-anchor": "center",
        "text-optional": true
      },
      paint: {
        "icon-color": "#ffffff",
        "icon-opacity": 1,
        "text-color": "#ffffff",
        "text-opacity": 1
      }
    };
  }
  return __toCommonJS(wejscie_exports);
})();
