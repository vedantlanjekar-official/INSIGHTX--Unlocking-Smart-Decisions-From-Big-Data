# YARN — Resource Management

## Role

YARN schedules MapReduce ApplicationMasters, Spark drivers/executors, and Tez/Hive LLAP workers on the cluster, isolating CPU/memory and enforcing queues.

## What you configure in production

- **Queues**: separate `marketing-batch` vs `marketing-interactive` capacities.
- **NodeManager** memory: align Spark executor memory + overhead with NM capacity.
- **Scheduler**: CapacityScheduler or FairScheduler for multi-tenant labs.

## Example `yarn-site.xml` (fragment — comments only; not loaded in simulation)

```xml
<!--
  yarn.resourcemanager.address: RM host for client submissions
  yarn.nodemanager.resource.memory-mb: per-node RAM for containers
  yarn.scheduler.maximum-allocation-mb: cap for a single container
  Spark on YARN: --master yarn --deploy-mode cluster
  MapReduce on YARN: mapreduce.framework.name=yarn
-->
```

## Simulation note

This repo runs Spark with `local[*]` and MapReduce as a local Python job. In production, the same JAR/Python egg would be submitted with `yarn jar` or `spark-submit --master yarn`.
