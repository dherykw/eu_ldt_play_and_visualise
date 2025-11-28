// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Piotr Gajownik
 */
import http from "k6/http";
import {check} from "k6";
import {htmlReport} from "https://raw.githubusercontent.com/benc-uk/k6-reporter/main/dist/bundle.js";
import {textSummary} from "https://jslib.k6.io/k6-summary/0.0.1/index.js";


export const options = {
    duration: '60s',
    vus: 20,
    rps: 20
};

const base_url = 'https://pv-int.ldttoolbox.app/'
const endpointsList = {
    dataSources: 'api/dataSources',
    municipalities: 'api/municipalities',
    dataLayers: 'api/dataLayers',
    maps: 'api/maps',
}


export default function () {
    const accessToken = __ENV.ACCESS_TOKEN;
    const headers = {
        "Content-Type": "application/json",
        "Cookie": "access_token=" + accessToken
    };
    const name = `testVu${__VU}Iter${__ITER}`
    const dataSourcePayload = {
        "name": name,
        "sourceConfiguration": {
            "type": "EXTERNAL",
            "url": "https://d2ad6b4ur7yvpq.cloudfront.net/naturalearth-3.3.0/ne_50m_populated_places.geojson",
            "headers": []
        },
        "securityConfiguration": {"type": "OTHER", "headers": []}
    }

    const createDataSource = http.post(base_url + endpointsList.dataSources, JSON.stringify(dataSourcePayload), {headers: headers});
    check(createDataSource, {
        'Create DataSource status is 201': (r) => r.status === 201
    });

    const responseCreateDataSource = JSON.parse(createDataSource.body);

    const getDataSource = http.get(base_url + endpointsList.dataSources + "/" + responseCreateDataSource.id,
        {headers: headers});
    check(getDataSource, {
        'GET DataSource status is 200': (r) => r.status === 200
    });
    dataSourcePayload.name = `modify_vu${__VU}_iter${__ITER}`
    const modifyDataSource = http.put(base_url + endpointsList.dataSources + "/" + responseCreateDataSource.id, JSON.stringify(dataSourcePayload), {headers: headers});
    check(modifyDataSource, {
        'Modify DataSource status is 200': (r) => r.status === 200
    });

    const municipalitiesPayload = {
        "name": `testVu${__VU}Iter${__ITER}MU`,
        "region": "AT_test",
        "geographicalBoundary": {"minLatitude": 1, "minLongitude": 0, "maxLatitude": 2, "maxLongitude": 1},
        "dataSources": [responseCreateDataSource.id]
    }
    const createMunicipalities = http.post(base_url + endpointsList.municipalities, JSON.stringify(municipalitiesPayload), {headers: headers});
    check(createMunicipalities, {
        'Create Municipality status is 201': (r) => r.status === 201
    });
    const responseCreateMunicipalities = JSON.parse(createMunicipalities.body);
    const municipalitiesId = responseCreateMunicipalities.id;

    const getMunicipality = http.get(base_url + endpointsList.municipalities + "/" + municipalitiesId,
        {headers: headers});
    check(getMunicipality, {
        'GET Municipality status is 200': (r) => r.status === 200
    });
    municipalitiesPayload.name = `modify_vu${__VU}_iter${__ITER}`
    const modifyMunicipalities = http.put(base_url + endpointsList.municipalities + "/" + municipalitiesId, JSON.stringify(municipalitiesPayload), {headers: headers});
    check(modifyMunicipalities, {
        'Modify Municipalities status is 200': (r) => r.status === 200
    });


    const dataLayerPayload = {
        "name": `testVu${__VU}Iter${__ITER}DL`,
        "dataSource": responseCreateDataSource.id,
        "scope": {"type": "UNIVERSAL", "municipality": municipalitiesId},
        "type": "BASE",
        "configuration": {}
    }


    const createDataLayer = http.post(base_url + endpointsList.dataLayers, JSON.stringify(dataLayerPayload), {headers: headers});
    check(createDataLayer, {
        'Create DataLayer status is 201': (r) => r.status === 201
    });
    const responseCreateDataLayer = JSON.parse(createDataLayer.body);
    const dataLayerId = responseCreateDataLayer.id;
    dataLayerPayload.name = `modify_vu${__VU}_iter${__ITER}`

    const modifyDataLayer = http.put(base_url + endpointsList.dataLayers + "/" + dataLayerId, JSON.stringify(dataLayerPayload),
        {headers: headers});
    check(modifyDataLayer, {
        'Modify DataLayer status is 200': (r) => r.status === 200
    });


    const getDataLayer = http.get(base_url + endpointsList.dataLayers + "/" + dataLayerId,
        {headers: headers});
    check(getDataLayer, {
        'GET DataLayer status is 200': (r) => r.status === 200
    });

    const deleteDataLayer = http.del(base_url + endpointsList.dataLayers + "/" + dataLayerId, null, {headers: {"Cookie": "access_token=" + accessToken}});
    check(deleteDataLayer, {
        'Delete DataLayer status is 204': (r) => r.status === 204
    });


    const deleteMunicipalities = http.del(base_url + endpointsList.municipalities + "/" + municipalitiesId, null, {headers: {"Cookie": "access_token=" + accessToken}});
    check(deleteMunicipalities, {
        'Delete Municipality status is 204': (r) => r.status === 204
    });

    const deleteDataSource = http.del(base_url + endpointsList.dataSources + "/" + responseCreateDataSource.id, null, {headers: {"Cookie": "access_token=" + accessToken}});
    check(deleteDataSource, {
        'Delete DataSource status is 204': (r) => r.status === 204
    });
}

export function handleSummary(data) {
    return {
        "summary.html": htmlReport(data),
        stdout: textSummary(data, {indent: " ", enableColors: true}),
    };
}
