# The Firestore emulator needs Java, so it runs in a container: nothing to install locally.
FROM node:24-trixie-slim
RUN apt-get update \
 && apt-get install -y --no-install-recommends openjdk-21-jre-headless \
 && rm -rf /var/lib/apt/lists/*
RUN npm install -g firebase-tools@15 \
 && firebase setup:emulators:firestore \
 && firebase setup:emulators:ui
WORKDIR /srv
