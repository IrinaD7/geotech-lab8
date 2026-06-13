import ngeohash from "ngeohash";

const API_KEY = "c89fa1d6-faa6-4e43-806c-b57da7014cdc";

//----------ГЕОКОДЕР----------
async function geocoder() {
  console.log("\n----------ГЕОКОДЕР----------\n");

  const address = "ул. Кремль, 15, Рязань";

  const directUrl = `https://catalog.api.2gis.com/3.0/items/geocode?q=${encodeURIComponent(address)}&fields=items.point&key=${API_KEY}`;

  console.log(`Прямой геокодинг:`);
  console.log(`Запрос: ${directUrl}`);

  try {
    const directResponse = await fetch(directUrl);
    const directData = await directResponse.json();

    const itemWithPoint = directData.result?.items?.find((item) => item.point);
    if (itemWithPoint) {
      const point = itemWithPoint.point;
      console.log(`Результат: "${address}" - [${point.lat}, ${point.lon}]`);
    } else {
      console.log(`Результат: Не удалось получить координаты.`);
    }
  } catch (error) {
    console.log(`Ошибка запроса: ${error.message}`);
  }

  console.log("\n---\n");

  const testLat = 54.635804;
  const testLon = 39.748336;

  const reverseUrl = `https://catalog.api.2gis.com/3.0/items/geocode?lat=${testLat}&lon=${testLon}&key=${API_KEY}`;

  console.log(`Обратный геокодинг:`);
  console.log(`Запрос: ${reverseUrl}`);

  try {
    const reverseResponse = await fetch(reverseUrl);
    const reverseData = await reverseResponse.json();

    if (reverseData.result?.items?.length > 0) {
      const nearestPlace = reverseData.result.items[0];
      console.log(
        `Результат: [${testLat}, ${testLon}] - "${nearestPlace.full_name}"`,
      );
    } else {
      console.log(`Результат: Адрес не найден.`);
    }
  } catch (error) {
    console.log(`Ошибка запроса: ${error.message}`);
  } finally {
    console.log(`----------------------------\n`);
  }
}

//----------ТАЙЛИНГ----------
function tiling() {
  console.log("\n----------ТАЙЛИНГ----------\n");

  const lat = 54.629221;
  const lng = 39.737111;
  const zoom = 15;

  const x = Math.floor(((lng + 180) / 360) * Math.pow(2, zoom));
  const y = Math.floor(
    ((1 -
      Math.log(
        Math.tan((lat * Math.PI) / 180) + 1 / Math.cos((lat * Math.PI) / 180),
      ) /
        Math.PI) /
      2) *
      Math.pow(2, zoom),
  );

  const tileUrl = `https://tile0.maps.2gis.com/v2/tiles/online_hd/${zoom}/${x}/${y}.png?key=${API_KEY}`;

  console.log(`Координаты: ${lat}, ${lng}`);
  console.log(`Масштаб: ${zoom}`);
  console.log(`Координаты тайла: x=${x}, y=${y}`);
  console.log(`Ссылка на тайл:\n${tileUrl}`);
  console.log("---------------------------\n");
}

// ----------ГЕОХЕШ----------
function geohash() {
  console.log("\n----------ГЕОХЕШ----------\n");

  const lat = 54.629221;
  const lng = 39.737111;
  const precision = 9;

  const geohash = ngeohash.encode(lat, lng, precision);
  console.log(`Кодирование: ${lat}, ${lng} - геохеш "${geohash}"`);

  const decoded = ngeohash.decode(geohash);
  const bbox = ngeohash.decode_bbox(geohash);
  console.log(
    `Декодирование: геохеш "${geohash}" - центр [${decoded.latitude}, ${decoded.longitude}]`,
  );
  console.log(
    `Границы ячейки: [${bbox[0]}, ${bbox[1]}, ${bbox[2]}, ${bbox[3]}]`,
  );
  console.log("--------------------------\n");
}

//----------ПОСТРОЕНИЕ МАРШРУТА----------
async function routing() {
  console.log("\n----------ПОСТРОЕНИЕ МАРШРУТА----------\n");

  const from = { lat: 54.635804, lon: 39.748336 }; // Рязанский Кремль
  const to = { lat: 54.630447, lon: 39.708242 }; // Гриб Мудрец

  const url = `https://routing.api.2gis.com/routing/7.0.0/global?key=${API_KEY}`;

  const requestBody = {
    points: [
      { type: "stop", lon: from.lon, lat: from.lat },
      { type: "stop", lon: to.lon, lat: to.lat },
    ],
    transport: "pedestrian",
    route_mode: "fastest",
    traffic_mode: "jam",
    locale: "ru",
  };

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(requestBody),
    });

    const data = await response.json();

    if (data.status === "OK" && data.result && data.result.length > 0) {
      const route = data.result[0];
      const distanceKm = (route.total_distance / 1000).toFixed(2);
      const durationMin = Math.round(route.total_duration / 60);

      console.log(`Маршрут построен!`);
      console.log(`Расстояние: ${distanceKm} км`);
      console.log(`Время в пути: ${durationMin} минут`);

      const allCoordinates = [];

      if (route.maneuvers && route.maneuvers.length > 0) {
        for (const maneuver of route.maneuvers) {
          if (maneuver.outcoming_path && maneuver.outcoming_path.geometry) {
            for (const geom of maneuver.outcoming_path.geometry) {
              if (geom.selection) {
                const wkt = geom.selection;
                const coordsMatch = wkt.match(/LINESTRING\((.+)\)/);
                if (coordsMatch && coordsMatch[1]) {
                  const points = coordsMatch[1].split(", ");
                  for (const point of points) {
                    const [lon, lat] = point.split(" ").map(Number);
                    allCoordinates.push([lon, lat]);
                  }
                }
              }
            }
          }
        }
      }

      const uniqueCoordinates = [];
      for (let i = 0; i < allCoordinates.length; i++) {
        if (
          i === 0 ||
          allCoordinates[i][0] !== allCoordinates[i - 1][0] ||
          allCoordinates[i][1] !== allCoordinates[i - 1][1]
        ) {
          uniqueCoordinates.push(allCoordinates[i]);
        }
      }

      const routeGeoJSON = {
        type: "FeatureCollection",
        features: [
          {
            type: "Feature",
            geometry: {
              type: "LineString",
              coordinates: uniqueCoordinates,
            },
            properties: {
              name: "Пешеходный маршрут",
              description: `От Рязанского Кремля до Гриба Мудреца`,
              distance_km: parseFloat(distanceKm),
              duration_min: durationMin,
              algorithm: route.algorithm || "стандартный",
            },
          },
          {
            type: "Feature",
            geometry: {
              type: "Point",
              coordinates: [from.lon, from.lat],
            },
            properties: {
              name: "Старт",
              address: "Рязанский Кремль",
            },
          },
          {
            type: "Feature",
            geometry: {
              type: "Point",
              coordinates: [to.lon, to.lat],
            },
            properties: {
              name: "Финиш",
              address: "Гриб Мудрец",
            },
          },
        ],
      };

      const fs = await import("fs");
      const fileName = `route_routing.geojson`;
      fs.writeFileSync(fileName, JSON.stringify(routeGeoJSON, null, 2));
    } else {
      console.log(`Маршрут не найден.`);
      if (data.error) {
        console.log(
          `   Ошибка: ${data.error.message || JSON.stringify(data.error)}`,
        );
      }
    }
  } catch (error) {
    console.log(`Ошибка запроса: ${error.message}`);
  }

  console.log("---------------------------------------\n");
}

//----------ИЗОХРОНЫ----------
async function isochrone() {
  console.log("\n---------ИЗОХРОНЫ----------\n");

  const center = { lat: 54.620482, lon: 39.715984 };
  const durations = [300, 600, 900];

  const url = `https://routing.api.2gis.com/isochrone/2.0.0?key=${API_KEY}`;

  const requestBody = {
    start: {
      lat: center.lat,
      lon: center.lon,
    },
    durations: durations,
    transport: "walking",
    reverse: false,
    detailed_response: true,
  };

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(requestBody),
    });

    const data = await response.json();

    if (data.status === "OK" && data.isochrones && data.isochrones.length > 0) {
      console.log(`Изохроны построены!`);
      console.log(`Способ передвижения: ${data.transport}`);

      const features = [];
      for (const isochrone of data.isochrones) {
        const durationMin = Math.round(isochrone.duration / 60);
        const durationSec = isochrone.duration;
        const status = isochrone.status || "OK";

        if (isochrone.geometry && status === "OK") {
          const wkt = isochrone.geometry;
          const polygonMatch = wkt.match(/MULTIPOLYGON\(\(\((.*)\)\)\)/);
          if (polygonMatch && polygonMatch[1]) {
            const pointsStr = polygonMatch[1];
            const rings = [];
            const ringPoints = pointsStr.split(/, /);
            const coordinates = [];
            for (const point of ringPoints) {
              const [lon, lat] = point.split(" ").map(Number);
              coordinates.push([lon, lat]);
            }
            rings.push(coordinates);

            features.push({
              type: "Feature",
              geometry: {
                type: "MultiPolygon",
                coordinates: [rings],
              },
              properties: {
                name: `Изохрона ${durationMin} минут`,
                duration_seconds: durationSec,
                duration_minutes: durationMin,
                transport: data.transport,
              },
            });
          }
        }
      }

      const isochroneGeoJSON = {
        type: "FeatureCollection",
        features: features,
      };

      const fs = await import("fs");
      const fileName = `isochrone_${center.lat}_${center.lon}.geojson`;
      fs.writeFileSync(fileName, JSON.stringify(isochroneGeoJSON, null, 2));
      console.log(`\nGeoJSON изохрон сохранён в файл: ${fileName}`);
      console.log(`Количество зон: ${features.length}`);
    } else {
      console.log(`Изохроны не построены.`);
      if (data.error) {
        console.log(
          `   Ошибка: ${data.error.message || JSON.stringify(data.error)}`,
        );
      }
    }
  } catch (error) {
    console.log(`Ошибка запроса: ${error.message}`);
  }

  console.log("---------------------------\n");
}

//----------ЗАДАНИЕ ПО ВАРИАНТУ----------
async function mainTask(geohash1, geohash2) {
  console.log("\n----------ЗАДАНИЕ ПО ВАРИАНТУ----------\n");
  console.log(`Входные геохеши: "${geohash1}" и "${geohash2}"`);

  try {
    const point1 = ngeohash.decode(geohash1);
    const point2 = ngeohash.decode(geohash2);

    console.log(`Центральные точки ячеек:`);
    console.log(`   ${geohash1} - [${point1.latitude}, ${point1.longitude}]`);
    console.log(`   ${geohash2} - [${point2.latitude}, ${point2.longitude}]`);

    const url1 = `https://catalog.api.2gis.com/3.0/items/geocode?point=${point1.longitude},${point1.latitude}&key=${API_KEY}`;
    const url2 = `https://catalog.api.2gis.com/3.0/items/geocode?point=${point2.longitude},${point2.latitude}&key=${API_KEY}`;

    const [resp1, resp2] = await Promise.all([fetch(url1), fetch(url2)]);
    const [data1, data2] = await Promise.all([resp1.json(), resp2.json()]);

    const address1 = data1.result?.items?.[0]?.full_name || "Адрес не найден";
    const address2 = data2.result?.items?.[0]?.full_name || "Адрес не найден";

    console.log(`Адреса центров ячеек:`);
    console.log(`   ${address1}`);
    console.log(`   ${address2}`);

    const routeUrl = `https://routing.api.2gis.com/routing/7.0.0/global?key=${API_KEY}`;

    const routeRequestBody = {
      points: [
        { type: "stop", lon: point1.longitude, lat: point1.latitude },
        { type: "stop", lon: point2.longitude, lat: point2.latitude },
      ],
      transport: "pedestrian",
      route_mode: "fastest",
      traffic_mode: "jam",
      locale: "ru",
    };

    const routeResp = await fetch(routeUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(routeRequestBody),
    });

    const routeData = await routeResp.json();

    if (
      routeData.status === "OK" &&
      routeData.result &&
      routeData.result.length > 0
    ) {
      const route = routeData.result[0];
      const distance = (route.total_distance / 1000).toFixed(2);
      const duration = Math.round(route.total_duration / 60);

      console.log(`Маршрут между точками:`);
      console.log(`   Расстояние: ${distance} км`);
      console.log(`   Время пешком: ${duration} минут`);

      const allCoordinates = [];

      if (route.maneuvers && route.maneuvers.length > 0) {
        for (const maneuver of route.maneuvers) {
          if (maneuver.outcoming_path && maneuver.outcoming_path.geometry) {
            for (const geom of maneuver.outcoming_path.geometry) {
              if (geom.selection) {
                const wkt = geom.selection;
                const coordsMatch = wkt.match(/LINESTRING\((.+)\)/);
                if (coordsMatch && coordsMatch[1]) {
                  const points = coordsMatch[1].split(", ");
                  for (const point of points) {
                    const [lon, lat] = point.split(" ").map(Number);
                    allCoordinates.push([lon, lat]);
                  }
                }
              }
            }
          }
        }
      }

      const uniqueCoordinates = [];
      for (let i = 0; i < allCoordinates.length; i++) {
        if (
          i === 0 ||
          allCoordinates[i][0] !== allCoordinates[i - 1][0] ||
          allCoordinates[i][1] !== allCoordinates[i - 1][1]
        ) {
          uniqueCoordinates.push(allCoordinates[i]);
        }
      }

      const routeGeoJSON = {
        type: "FeatureCollection",
        features: [
          {
            type: "Feature",
            geometry: {
              type: "LineString",
              coordinates: uniqueCoordinates,
            },
            properties: {
              name: "Пешеходный маршрут",
              description: `От "${address1}" до "${address2}"`,
              distance_km: parseFloat(distance),
              duration_min: duration,
              algorithm: route.algorithm || "стандартный",
            },
          },
          {
            type: "Feature",
            geometry: {
              type: "Point",
              coordinates: [point1.longitude, point1.latitude],
            },
            properties: {
              name: "Старт",
              geohash: geohash1,
              address: address1,
            },
          },
          {
            type: "Feature",
            geometry: {
              type: "Point",
              coordinates: [point2.longitude, point2.latitude],
            },
            properties: {
              name: "Финиш",
              geohash: geohash2,
              address: address2,
            },
          },
        ],
      };

      const fs = await import("fs");
      const fileName = `route_${geohash1}_${geohash2}.geojson`;
      fs.writeFileSync(fileName, JSON.stringify(routeGeoJSON, null, 2));
      console.log(`Маршрут сохранён в файл: ${fileName}`);
      console.log(`Количество точек маршрута: ${uniqueCoordinates.length}`);
    } else {
      console.log(`\nМаршрут между ${geohash1} и ${geohash2} не найден.`);
      if (routeData.error) {
        console.log(
          `Ошибка: ${routeData.error.message || JSON.stringify(routeData.error)}`,
        );
      }
    }
  } catch (error) {
    console.log(`Ошибка: ${error.message}`);
  } finally {
    console.log("---------------------------------------\n");
  }
}

//----------ДЕМОНСТРАЦИЯ РАБОТЫ----------
async function demonstrateExamples() {
  console.log("\n----------ДЕМОНСТРАЦИЯ РАБОТЫ----------\n");

  const examples = [
    {
      hash1: "ucsnzb4w",
      hash2: "ucsnzb4y",
      desc: "Пример 1: Близкие точки",
    },
    {
      hash1: "ucsnzb4y",
      hash2: "ucsq9p49",
      desc: "Пример 2: Разные районы Рязани",
    },
    {
      hash1: "ucsqbdvn",
      hash2: "ucsnxvuc",
      desc: "Пример 3: Север и юг Рязани",
    },
    {
      hash1: "invalid_geohash",
      hash2: "ucsnxvuc",
      desc: "Пример 4: Неверный формат геохеша",
    },
    {
      hash1: "ucsnxvuc",
      hash2: "ucsnxvuc",
      desc: "Пример 5: Одинаковые геохеши",
    },
  ];

  for (let i = 0; i < examples.length; i++) {
    const ex = examples[i];

    console.log(`\n${ex.desc}\n`);

    try {
      const geohashPattern = /^[0-9b-hj-km-np-z]+$/i;
      const valid1 = geohashPattern.test(ex.hash1);
      const valid2 = geohashPattern.test(ex.hash2);

      if (!valid1 || !valid2) {
        console.log(`ОШИБКА: Неверный формат геохеша`);
        console.log(
          `   "${ex.hash1}" — допустимы только буквы и цифры (без a,i,l,o)`,
        );
        continue;
      }

      const point1 = ngeohash.decode(ex.hash1);
      const point2 = ngeohash.decode(ex.hash2);

      console.log(`   Геохеш 1: ${ex.hash1}`);
      console.log(
        `   Центр ячейки: [${point1.latitude.toFixed(6)}, ${point1.longitude.toFixed(6)}]`,
      );
      console.log(`   Геохеш 2: ${ex.hash2}`);
      console.log(
        `   Центр ячейки: [${point2.latitude.toFixed(6)}, ${point2.longitude.toFixed(6)}]`,
      );

      if (
        point1.latitude === point2.latitude &&
        point1.longitude === point2.longitude
      ) {
        console.log(`\n   ОШИБКА: Оба геохеша указывают на одну и ту же точку`);
        console.log(
          `   Маршрут между одинаковыми точками не может быть построен.`,
        );
        continue;
      }

      console.log(`\n   Поиск адресов`);

      const url1 = `https://catalog.api.2gis.com/3.0/items/geocode?point=${point1.longitude},${point1.latitude}&key=${API_KEY}`;
      const url2 = `https://catalog.api.2gis.com/3.0/items/geocode?point=${point2.longitude},${point2.latitude}&key=${API_KEY}`;

      const [resp1, resp2] = await Promise.all([fetch(url1), fetch(url2)]);
      const [data1, data2] = await Promise.all([resp1.json(), resp2.json()]);

      const address1 = data1.result?.items?.[0]?.full_name || "Адрес не найден";
      const address2 = data2.result?.items?.[0]?.full_name || "Адрес не найден";

      console.log(`   Адрес 1: ${address1}`);
      console.log(`   Адрес 2: ${address2}`);

      console.log(`\n   Построение пешеходного маршрута`);

      const routeUrl = `https://routing.api.2gis.com/routing/7.0.0/global?key=${API_KEY}`;
      const routeBody = {
        points: [
          { type: "stop", lon: point1.longitude, lat: point1.latitude },
          { type: "stop", lon: point2.longitude, lat: point2.latitude },
        ],
        transport: "pedestrian",
        route_mode: "fastest",
        locale: "ru",
      };

      const routeResp = await fetch(routeUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(routeBody),
      });

      const routeData = await routeResp.json();

      if (
        routeData.status === "OK" &&
        routeData.result &&
        routeData.result.length > 0
      ) {
        const route = routeData.result[0];
        const distanceKm = (route.total_distance / 1000).toFixed(2);
        const durationMin = Math.round(route.total_duration / 60);

        console.log(`   Маршрут построен!`);
        console.log(`   Расстояние: ${distanceKm} км`);
        console.log(`   Время пешком: ${durationMin} минут`);

        const routeGeoJSON = {
          type: "Feature",
          geometry: {
            type: "LineString",
            coordinates: [],
          },
          properties: {
            from: address1,
            to: address2,
            geohash1: ex.hash1,
            geohash2: ex.hash2,
            distance_km: parseFloat(distanceKm),
            duration_min: durationMin,
          },
        };
      } else {
        console.log(`   Маршрут не найден`);
      }
    } catch (error) {
      console.log(`\n   ОШИБКА: ${error.message}`);
    }

    console.log(`\n--------------------------------------`);
  }

  console.log("--------------------------------------\n");
}

async function main() {
  await geocoder();
  tiling();
  geohash();
  await routing();
  await isochrone();
  await mainTask("ucsqb3rbh", "ucsq8rjre");
  await demonstrateExamples();
}

main();
