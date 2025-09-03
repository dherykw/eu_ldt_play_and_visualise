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


async function sendData(dataObject: any, endpoint: string) {
    const accessToken = fs.readFileSync("accessToken.txt", 'utf8');

    const headers = {
        "Content-Type": "application/json",
        "Cookie": "access_token=" + accessToken
    };
    return await axios.post(
        apiUrl + endpoint,
        dataObject
        , {headers: headers}
    )
}

export async function createData(dataName: string) {
    const dataArray = JSON.parse(fs.readFileSync(__dirname + `/${dataName}.json`, 'utf8'));

    for (const dataObject of dataArray) {
        if (dataName === 'municipalities') {
            const dataSourceToSet = JSON.parse(fs.readFileSync(__dirname + `/temp/dataSources/${dataObject.dataSources[0]}.json`, 'utf8'))
            dataObject.dataSources[0] = dataSourceToSet.id
        }
        if (dataName === 'dataLayers') {
            const dataSourceToSet = JSON.parse(fs.readFileSync(__dirname + `/temp/dataSources/${dataObject.dataSource}.json`, 'utf8'))
            const municipalityToSet = JSON.parse(fs.readFileSync(__dirname + `/temp/municipalities/${dataObject.scope.municipality}.json`, 'utf8'))
            dataObject.dataSource = dataSourceToSet.id
            dataObject.scope.municipality = municipalityToSet.id
        }
        const response = await sendData(dataObject, 'api/' + dataName);
        fs.mkdirSync(__dirname + `/temp/${dataName}`, {recursive: true})
        fs.writeFileSync(__dirname + `/temp/${dataName}/` + dataObject.name + '.json', JSON.stringify(response.data));
        console.log(
            `Created ${dataName}: ${dataObject.name}`
        )
    }
}

export default async function globalSetup() {
    await getToken();
    await createData('dataSources');
    await createData('municipalities');
    await createData('dataLayers');
}

globalSetup().then(() => {
    console.log('Finished global setup.');
}).catch((error) => {
    console.error('Error during global setup:', error);
});
