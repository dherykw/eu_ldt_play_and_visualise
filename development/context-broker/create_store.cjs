#!/usr/bin/env node
// curl -X GET 'http://localhost:9090/ngsi-ld/v1/entities/urn:ngsi-ld:Store:001'

let http = require('http');

let data = JSON.stringify({
    "id": "urn:ngsi-ld:Store:001",
    "type": "Store",
    "@context": [
        "https://uri.etsi.org/ngsi-ld/v1/ngsi-ld-core-context.jsonld"
    ],
    "name": {
        "type": "Property",
        "value": "Central Market"
    },
    "location": {
        "type": "GeoProperty",
        "value": {
            "type": "Point",
            "coordinates": [-0.379, 39.474]
        }
    }
});

let options = {
    hostname: 'localhost',
    port: 9090,
    path: '/ngsi-ld/v1/entities',
    method: 'POST',
    headers: {
        'Content-Type': 'application/ld+json',
        'Content-Length': data.length
    }
};

let req = http.request(options, function(res) {
    console.log('statusCode: ' + res.statusCode);
    res.on('data', function(d) {
        process.stdout.write(d);
    });
});

req.on('error', function(error) {
    console.error(error);
});

req.write(data);
req.end();
