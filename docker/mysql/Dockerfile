FROM mysql:8.4.13@sha256:a81d043930e51745522bd5c430961cf8286f0a23f0a9a2a6e0108f7ea71b0902

# Orbit uses mysql2 and the classic mysql/mysqladmin clients, never MySQL Shell.
# Remove its bundled Python environment; retain the official server/entrypoint.
RUN microdnf remove -y mysql-shell \
    && rm -rf /usr/lib/mysqlsh \
    && microdnf clean all
