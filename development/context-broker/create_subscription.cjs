#!/usr/bin/env node

const http = require('http');

const DATALAYER_ID = "datalayer-id";
const API_KEY = "generated-api-key-12345";
const NOTIFICATION_URL = `http://localhost:3000/api/notifications/${DATALAYER_ID}/${API_KEY}`;
const subscriptionRequest = {
  "id": "urn:ngsi-ld:Subscription:StorePeopleCount",
  "type": "Subscription",
  "entities": [{
    "type": "Store"
  }],
  "watchedAttributes": [
    "peopleCount"
  ],
  "notification": {
    "format": "keyValues",
    "endpoint": {
      "uri": NOTIFICATION_URL,
      "accept": "application/json",
    }
  }
}
const data = JSON.stringify(subscriptionRequest);

const options = {
  hostname: 'localhost',
  port: 9090,
  path: '/ngsi-ld/v1/subscriptions',
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Content-Length': data.length
  }
};

const req = http.request(options, res => {
  console.log(`statusCode: ${res.statusCode}`);
  res.on('data', d => {
    process.stdout.write(d);
  });
});

req.on('error', error => {
  console.error(error);
});

req.write(data);
req.end();
