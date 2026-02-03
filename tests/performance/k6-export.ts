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
    duration: '1m',
    vus: 10,
    rps: 2
};

const mapId = '34886776-0121-4079-803e-5def654ebbe0'
const layersArray = ['3af49554-c7c1-403d-8cfb-41126ab6a391', '4ece1154-870d-4613-b7b5-4955cbdc8209', '1089a6d2-b64a-4188-af16-47ea506193f9']
const layersEncoded = encodeURIComponent(JSON.stringify(layersArray))

const base_url = 'https://pv-int.ldttoolbox.app/'
const endpointsList = [
    `api/maps/${mapId}/image?exportData={%22format%22:%22png%22,%22width%22:1338,%22height%22:928,%22legend%22:false,%22layers%22:${layersEncoded}}`,
    `api/maps/${mapId}/image?exportData={%22format%22:%22jpeg%22,%22width%22:1338,%22height%22:928,%22legend%22:false,%22layers%22:${layersEncoded}}`,
    `api/maps/${mapId}/image?exportData={%22format%22:%22gif%22,%22width%22:1338,%22height%22:928,%22legend%22:false,%22layers%22:${layersEncoded}}`,
    `api/maps/${mapId}/image?exportData={%22format%22:%22svg%22,%22width%22:1338,%22height%22:928,%22legend%22:false,%22layers%22:${layersEncoded}}`,
]

export default function () {
    const accessToken = __ENV.ACCESS_TOKEN;
    const headers = {
        "Content-Type": "application/json",
        "Cookie": "access_token=" + accessToken
    };
    const fileIndex = __VU % endpointsList.length

    const getExportMap1 = http.get(base_url + endpointsList[fileIndex],
        {headers: headers});
    check(getExportMap1, {
        'GET MAP 1 export status is 200': (r) => r.status === 200
    });

}

export function handleSummary(data) {
    return {
        "summary.html": htmlReport(data),
        stdout: textSummary(data, {indent: " ", enableColors: true}),
    };
}
