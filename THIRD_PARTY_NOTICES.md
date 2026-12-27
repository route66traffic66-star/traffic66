# Third-party data in traffic66

traffic66 itself contains no third-party code beyond its Go modules (see
`go.mod`). It includes the following data.

## DB-IP Lite

`internal/geo/dbip/country.mmdb.gz` and `internal/geo/dbip/asn.mmdb.gz`:
DB-IP "IP to Country Lite" and "IP to ASN Lite", in MaxMind DB format as
packaged by the ip-location-db project.

IP Geolocation by DB-IP (https://db-ip.com), licensed under the Creative
Commons Attribution 4.0 International License
(https://creativecommons.org/licenses/by/4.0/). traffic66 shows this
attribution on the pages that use the data.

## IPsum and the Tor exit list

`internal/enrich/library/library.txt.gz`: addresses with the number of public
blacklists each is on, made by `tools/library` from

- IPsum by Miroslav Stampar (https://github.com/stamparm/ipsum), released
  into the public domain under The Unlicense (https://unlicense.org);
- the list of exit addresses published by the Tor Project
  (https://check.torproject.org/torbulkexitlist), released under CC0 1.0.

The program does not contain the DROP lists of the Spamhaus Project
(https://www.spamhaus.org/drop/). An installation downloads them from
Spamhaus when an administrator asks for an update of the library, and names
their source on the page.

## Natural Earth

`internal/web/static/world.json`: country outlines derived from Natural
Earth 1:50m Admin 0 – Countries (https://www.naturalearthdata.com), public
domain, via world-atlas (https://github.com/topojson/world-atlas, ISC
license), simplified and projected by `tools/worldmap/build.mjs`.
