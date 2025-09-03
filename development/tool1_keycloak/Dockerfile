FROM quay.io/keycloak/keycloak:26.0.0
USER root
RUN mkdir -p /opt/keycloak/data/import
COPY keycloak-container/realm-export.json /opt/keycloak/data/import/
RUN chown -R keycloak:keycloak /opt/keycloak/data/import \
    && chmod 644 /opt/keycloak/data/import/realm-export.json
USER keycloak
ENTRYPOINT ["/opt/keycloak/bin/kc.sh", "start-dev", "--import-realm", "--http-enabled=true", "--hostname-strict=false"]
