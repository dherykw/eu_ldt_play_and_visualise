#!/usr/bin/env node

const http = require('http');

const ENTITY_ID = 'urn:ngsi-ld:Store:001';
const BROKER_HOST = 'localhost';
const BROKER_PORT = 9090;
const UPDATE_INTERVAL_MS = 3000;

let peopleCount = 50;
const MAX_CHANGE = 5;

function sendUpdate(count) {
    const data = JSON.stringify({
        "peopleCount": {
            "type": "Property",
            "value": count
        }
    });

    const options = {
        hostname: BROKER_HOST,
        port: BROKER_PORT,
        path: `/ngsi-ld/v1/entities/${ENTITY_ID}/attrs`,
        method: 'PATCH',
        headers: {
            'Content-Type': 'application/json',
            'Content-Length': data.length
        }
    };

    const req = http.request(options, res => {
        console.log(`Sensor update sent. Status: ${res.statusCode}, People Count: ${count}`);
    });

    req.on('error', error => {
        console.error(`Error sending sensor update: ${error.message}`);
    });

    req.write(data);
    req.end();
}

function simulateSensor() {
    const change = Math.floor(Math.random() * (MAX_CHANGE * 2 + 1)) - MAX_CHANGE;
    peopleCount = Math.max(0, peopleCount + change);
    sendUpdate(peopleCount);
}

setInterval(simulateSensor, UPDATE_INTERVAL_MS);
