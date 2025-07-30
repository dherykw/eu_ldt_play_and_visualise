import axios from "axios";
import * as dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import * as fs from "fs";
// @ts-ignore
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
dotenv.config({path: `${__dirname}/.env`});


const baseurl = process.env.API_URL;
const dataPaths = ["api/dataSources"];

export async function globalTeardown() {
  console.log("Cleaning up...");
  if(fs.existsSync("accessToken.txt")) {
    const tokens = fs.readFileSync("accessToken.txt", "utf8");
    for (const path of dataPaths) {
      console.log(baseurl + path)
      const getConfig = {
        method: "get",
        maxBodyLength: Infinity,
        url: baseurl + path,
        headers: {
          "Cookie": `i18next=en-GB; access_token=${tokens};`,
        }
      };
      const getResponse = await axios.request(getConfig);
      console.log(getResponse.data);
      const listOfDS = getResponse.data.map(item => {
        if (item.name.startsWith("modify_vu")) {
          return item.id;
        }
      })
        .filter(id => id !== undefined);
      if (listOfDS.length > 0) {
        console.log("Cleaning up: " + path);
      }
      for (const element of listOfDS) {
        getConfig.url = baseurl + path + "/" + element;
        getConfig.method = "delete";
        await axios.request(getConfig);
      }
    }
  }
}

export default globalTeardown;

globalTeardown().then()
