# k6 Load Testing Guide

This guide shows how to install and run k6 performance tests in the current directory.

## Installation and execution

### Installation
- Installation manual is in [Grafana K6](https://grafana.com/docs/k6/latest/set-up/install-k6/)
or
- Download docker image and run scripts with npm script from [package.json](../package.json) in the tests' directory.

### Execution
- Run tests with npm script from [package.json](../package.json) in the tests' directory.
  ```npm run performance```

- Run tests with k6 local installation:
```k6 run k6-test.js```

## Environment Variables
All environment variables are stored in the [k6.env](./.env) file.
If you do not have a file, copy it from the [.env.example](./.env.example) file and fill it with valid data.

## Test script
Script is stored in the [k6-test.js](./k6-test.ts) file.


## Results
### Docker run
Docker run shows results only in the console and it looks like this:

     ✓ Create DataSource status is 201
     ✓ GET DataSource status is 200
     ✓ Modify DataSource status is 200
     ✓ Create Municipality status is 201
     ✓ GET Municipality status is 200
     ✓ Modify Municipalities status is 200
     ✓ Create DataLayer status is 201
     ✓ Modify DataLayer status is 200
     ✓ GET DataLayer status is 200
     ✓ Delete DataLayer status is 204
     ✓ Delete Municipality status is 204
     ✓ Delete DataSource status is 204

```
     checks.........................: 100.00% ✓ 12       ✗ 0  
     data_received..................: 13 kB   4.5 kB/s
     data_sent......................: 28 kB   10 kB/s
     http_req_blocked...............: avg=5.21ms  min=3µs     med=4.5µs   max=62.49ms  p(90)=22.7µs  p(95)=28.13ms 
     http_req_connecting............: avg=2.41ms  min=0s      med=0s      max=29.01ms  p(90)=0s      p(95)=13.05ms 
     http_req_duration..............: avg=58.37ms min=39.06ms med=51.7ms  max=118.41ms p(90)=67.54ms p(95)=90.8ms  
       { expected_response:true }...: avg=58.37ms min=39.06ms med=51.7ms  max=118.41ms p(90)=67.54ms p(95)=90.8ms  
     http_req_failed................: 0.00%   ✓ 0        ✗ 12 
     http_req_receiving.............: avg=58.91µs min=23µs    med=37.5µs  max=243µs    p(90)=74µs    p(95)=150.04µs
     http_req_sending...............: avg=21.74µs min=10µs    med=18.5µs  max=52µs     p(90)=37.5µs  p(95)=44.84µs 
     http_req_tls_handshaking.......: avg=2.7ms   min=0s      med=0s      max=32.42ms  p(90)=0s      p(95)=14.58ms 
     http_req_waiting...............: avg=58.29ms min=39.01ms med=51.64ms max=118.31ms p(90)=67.48ms p(95)=90.73ms 
     http_reqs......................: 12      4.282554/s
     iteration_duration.............: avg=2.8s    min=2.8s    med=2.8s    max=2.8s     p(90)=2.8s    p(95)=2.8s    
     iterations.....................: 1       0.35688/s
     vus............................: 1       min=1      max=1
```
### Local K6 run can show results in the console and in the HTML report.
![img.png](reportExample.png)
