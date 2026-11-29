#!/usr/bin/env bash
#
DIR=`dirname $0`
WEBDIR=`realpath $DIR`

# docker build -t glacieronehealth:latest .

docker run -ti --workdir /app \
    --volume "$WEBDIR:/app:z" \
    --publish "8080:8080" \
    --publish "5173:5173" \
    --rm \
    --name fraenk \
    --user `id -u` \
    glacieronehealth:24 bash

