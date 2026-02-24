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
    vus: 20,
    rps: 2
};
const reportDetails = {
    mapId: 'b69ce81b-a792-4556-802a-f6bc8a4bc36d',
    reportId: '64ef88f5-fabd-42f9-aefb-61a82d5958a7',
    instanceId: '21716fcf-7a77-4870-98c4-9efb02f8b189'
}

const base_url = 'https://pv-int.ldttoolbox.app/'
const endpointsList = [
    `api/maps/${reportDetails.mapId}/reports/${reportDetails.reportId}/instances/${reportDetails.instanceId}/file`,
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
