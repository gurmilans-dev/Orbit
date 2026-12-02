FROM mysql:8.4.13@sha256:8c233bad33d520a7aae1c1e619c3a9775f4a1ba2d463d692fada04ec7f40be00

# Orbit uses mysql2 and the classic mysql/mysqladmin clients, never MySQL Shell.
# Remove its bundled Python environment; retain the official server/entrypoint.
RUN microdnf remove -y mysql-shell \
    && rm -rf /usr/lib/mysqlsh \
    && microdnf install -y sqlite-libs-3.34.1-12.el9_9 \
    && microdnf clean all
