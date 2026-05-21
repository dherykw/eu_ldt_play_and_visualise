// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Piotr Gajownik
 *   Fernando Navarro Páez
 */
import * as dotenv from 'dotenv';
import * as fs from "fs";
import axios from "axios";
import {getToken, ApiUser} from "./getToken";
import {fileURLToPath} from "url";
import {dirname} from "path";

// @ts-ignore
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({path: `${__dirname}/../acceptance/.env`});
console.log(process.env.API_URL);
const apiUrl = process.env.API_URL;

function getRoundedDateTimeString(): string {
    const now = new Date();
    const minutes = now.getUTCMinutes();
    const roundedMinutes = Math.ceil(minutes / 10) * 10;

    now.setUTCMinutes(roundedMinutes);
    now.setUTCSeconds(0);
    now.setUTCMilliseconds(0);

    const year = now.getUTCFullYear();
    const month = String(now.getUTCMonth() + 1).padStart(2, '0');
    const day = String(now.getUTCDate()).padStart(2, '0');
    const hours = String(now.getUTCHours()).padStart(2, '0');
    const mins = String(now.getUTCMinutes()).padStart(2, '0');
    const secs = String(now.getUTCSeconds()).padStart(2, '0');

    return `${year}${month}${day}T${hours}${mins}${secs}Z`;
}


async function sendData(dataObject: any, endpoint: string, tokens: any) {
    const headers = {
        "Content-Type": "application/json",
        "Cookie": "access_token=" + tokens.access_token
    };
    try {
        return await axios.post(
            apiUrl + endpoint,
            dataObject
            , {headers: headers}
        )
    } catch (error: any) {
        console.error(`Error sending data to ${endpoint}:`, error.message);
        if (error.response) {
            console.error('Response status:', error.response.status);
            console.error('Response data:', error.response.data);
        } else if (error.request) {
            console.error('No response received:', error.code);
            console.error('Errors:', error.errors);
        }
        throw error;
    }
}

export async function createData(dataName: string, tokens: any, repeat = 1) {
    const dataArray = JSON.parse(fs.readFileSync(__dirname + `/${dataName}.json`, 'utf8'));

    for (const dataObject of dataArray) {
        const objectToSend = {...dataObject}
        if (dataName === 'dataLayers') {
            const dataSourceToSet = JSON.parse(fs.readFileSync(__dirname + `/temp/dataSources/${objectToSend.dataSource}.json`, 'utf8'))
            objectToSend.dataSource = dataSourceToSet.id
        }
        let endpointPath = dataName;

        if (objectToSend.layerName) {
            const layerId = JSON.parse(fs.readFileSync(__dirname + `/temp/dataLayers/${objectToSend.layerName}.json`, 'utf8'))
            objectToSend.layerName = undefined;
            endpointPath = `dataLayers/${layerId.id}/plots`
        }

        if (dataName === 'maps') {
            const styleUrl = JSON.parse(fs.readFileSync(__dirname + `/temp/dataLayers/${objectToSend.style_url}.json`, 'utf8'))
            objectToSend.style_url = styleUrl.id
            const layer = JSON.parse(fs.readFileSync(__dirname + `/temp/dataLayers/${objectToSend.layers[0].configuration.name}.json`, 'utf8'))
            objectToSend.layers[0].id = layer.id;
            objectToSend.layers[0].configuration.key = layer.id + '-circle';
            const plotLayer = objectToSend.plots[0].configuration.dataLayerId;
            const plotLayerId = JSON.parse(fs.readFileSync(__dirname + `/temp/dataLayers/${plotLayer}.json`, 'utf8'))
            const plot = JSON.parse(fs.readFileSync(__dirname + `/temp/plots/${objectToSend.plots[0].configuration.name}.json`, 'utf8'))
            objectToSend.plots[0].configuration.dataLayerId = plotLayerId.id;
            objectToSend.plots[0].id = plot.id;
            objectToSend.plots[0].configuration.key = 'plot-' + plot.id;
        }

        if (dataName === 'reports') {
            const mapName = objectToSend.map
            const mapId = JSON.parse(fs.readFileSync(__dirname + `/temp/maps/${mapName}.json`, 'utf8'))
            objectToSend.map = undefined;
            endpointPath = `maps/${mapId.id}/reports`
            // const layerId = JSON.parse(fs.readFileSync(__dirname + `/temp/dataLayers/${objectToSend.layers[0]}.json`, 'utf8'))
            // objectToSend.layers[0] = layerId.id
            objectToSend.layers[0] = mapId.layers[0].layerId
            const plot = JSON.parse(fs.readFileSync(__dirname + `/temp/plots/${objectToSend.plots[0]}.json`, 'utf8'))
            objectToSend.plots[0] = plot.id
            objectToSend.plotLayer = undefined;
            objectToSend.frecuency = `DTSTART:${getRoundedDateTimeString()}\nRRULE:FREQ=DAILY;COUNT=1`
        }

        for (let i = 0; i < repeat; i++) {
            let resourceName = objectToSend.name
            if (i > 0 || dataName === 'maps') {
                objectToSend.name = dataObject.name + i;
                resourceName = dataObject.name + i;
            }
            const response = await sendData(objectToSend, 'api/' + endpointPath, tokens);
            fs.mkdirSync(__dirname + `/temp/${dataName}`, {recursive: true})
            fs.writeFileSync(__dirname + `/temp/${dataName}/` + resourceName + '.json', JSON.stringify(response.data));
            console.log(
                `Created ${dataName}: ${resourceName}`
            )
        }


    }
}

async function createVisualTestMaps() {
    const adminTokens = await getToken(ApiUser.TOOL1_ADMIN);
    const techTokens = await getToken(ApiUser.TOOL1_TECHNICIAN);

    // Get required layer IDs
    const baseLayer = JSON.parse(fs.readFileSync(__dirname + `/temp/dataLayers/BaseLayer.json`, 'utf8'));
    const riversLayer = JSON.parse(fs.readFileSync(__dirname + `/temp/dataLayers/Rivers.json`, 'utf8'));

    const mapsConfig = [
        { name: 'MAP_admin_priv', scope: 'PRIVATE', tokens: adminTokens },
        { name: 'MAP_admin_pub', scope: 'PUBLIC', tokens: adminTokens },
        { name: 'MAP_admin_res', scope: 'RESTRICTED', tokens: adminTokens },
        { name: 'MAP_tech_priv', scope: 'PRIVATE', tokens: techTokens },
        { name: 'MAP_tech_pub', scope: 'PUBLIC', tokens: techTokens },
        { name: 'MAP_tech_res', scope: 'RESTRICTED', tokens: techTokens },
    ];

    for (const config of mapsConfig) {
        const mapObject = {
            name: config.name,
            description: 'test',
            scope: config.scope,
            style_url: baseLayer.id,
            layers: [
                {
                    id: riversLayer.id,
                    configuration: {
                        key: riversLayer.id + '-line',
                        name: 'VIS_Pinkie',
                        type: 'line',
                        unit: 'M',
                        color: '#ffc0cbff',
                        height: '0',
                        opacity: '100',
                        beforeKey: null,
                        visibility: 'true',
                        interactive: 'false'
                    }
                }
            ],
            plots: [],
            municipalities: []
        };

        const response = await sendData(mapObject, 'api/maps', config.tokens);
        console.log(`Created map: ${response.data.name} with scope ${response.data.scope}`);
    }
}

export default async function globalSetup() {
    const tokens = await getToken()
    await createData('dataSources', tokens);
    await createData('municipalities', tokens);
    await createData('dataLayers', tokens);
    await createData('plots', tokens);
    await createData('maps', tokens, 5);
    await createVisualTestMaps();
    await createData('reports', tokens);
}

// Execute when running directly (not when imported by Playwright)
if (process.argv[1] === fileURLToPath(import.meta.url)) {
    globalSetup().catch(error => {
        console.error('Error during setup:', error);
        process.exit(1);
    });
}
