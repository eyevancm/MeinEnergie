#!/bin/bash
docker exec meinenergie-chaos_proxy-1 sh -c 'echo "{\"upstream_failures\": true, \"error_rate\": 0.5, \"slow_degradation\": true, \"max_delay\": 3.0}" > chaos_state.json'
