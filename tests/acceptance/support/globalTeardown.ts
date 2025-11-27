// SPDX-License-Identifier: EUPL-1.2
/*
 * Copyright (c) 2025, European Commission. Licensed under the EUPL-1.2
 * Authors:
 *   Piotr Gajownik
 */
import axios from "axios";
import * as dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import * as fs from "fs";
// @ts-ignore
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
dotenv.config({path: `${__dirname}/../.env`});


const baseurl = process.env.API_URL;
const dataPaths = ["api/dataSources", 'api/municipalities'];

export async function globalTeardown() {
  if(fs.existsSync("accessToken.txt")) {
    const accessToken = fs.readFileSync("accessToken.txt", "utf8");
    for (const path of dataPaths) {
      const getConfig = {
        method: "get",
        maxBodyLength: Infinity,
        url: baseurl + path,
        headers: {
          "Authorization": "Bearer " + accessToken
        }
      };
      const getResponse = await axios.request(getConfig);
      const listOfDS = getResponse.data.map(item => {
        if (item.name.startsWith("AT_")) {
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

