// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Piotr Gajownik
 */
import * as dotenv from 'dotenv';
import * as fs from "fs";
import axios from "axios";
import {getToken} from "./getToken";
import {fileURLToPath} from "url";
import {dirname} from "path";

// @ts-ignore
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({path: `${__dirname}/../acceptance/.env`});
console.log(process.env.API_URL);
const apiUrl = process.env.API_URL;


async function sendData(dataObject: any, endpoint: string, tokens: any) {
    const headers = {
        "Content-Type": "application/json",
        "Cookie": "access_token=" + tokens.access_token
    };
    return await axios.post(
        apiUrl + endpoint,
        dataObject
        , {headers: headers}
    )
}

export async function createData(dataName: string, tokens: any) {
    const dataArray = JSON.parse(fs.readFileSync(__dirname + `/${dataName}.json`, 'utf8'));

    for (const dataObject of dataArray) {
        const objectToSend = {...dataObject}
        if (dataName === 'municipalities' && dataObject.dataSources[0]) {
            const dataSourceToSet = JSON.parse(fs.readFileSync(__dirname + `/temp/dataSources/${objectToSend.dataSources[0]}.json`, 'utf8'))
            objectToSend.dataSources[0] = dataSourceToSet?.id
        }
        if (dataName === 'dataLayers') {
            const dataSourceToSet = JSON.parse(fs.readFileSync(__dirname + `/temp/dataSources/${objectToSend.dataSource}.json`, 'utf8'))
            objectToSend.dataSource = dataSourceToSet.id
        }
        if (objectToSend.layerName) {
            const layerId = JSON.parse(fs.readFileSync(__dirname + `/temp/dataLayers/${objectToSend.layerName}.json`, 'utf8'))
            objectToSend.layerName = undefined;
            dataName = `dataLayers/${layerId.id}/plots`
        }
        const response = await sendData(objectToSend, 'api/' + dataName, tokens);
        fs.mkdirSync(__dirname + `/temp/${dataName}`, {recursive: true})
        fs.writeFileSync(__dirname + `/temp/${dataName}/` + dataObject.name + '.json', JSON.stringify(response.data));
        console.log(
            `Created ${dataName}: ${dataObject.name}`
        )
    }
}

export default async function globalSetup() {
    await getToken();
    const tokens = await getToken()
    await createData('dataSources', tokens);
    await createData('municipalities', tokens);
    await createData('dataLayers', tokens);
    await createData('plots', tokens);
}
