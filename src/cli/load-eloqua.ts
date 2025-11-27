import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { IntegrationService } from '../integration/integration.service';

async function bootstrap() {
  // Obtener argumentos de la línea de comandos
  const args = process.argv.slice(2);

  if (args.length < 2) {
    console.log('\n❌ Uso incorrecto\n');
    console.log('Opciones:');
    console.log('  1. Cargar solo FHA:');
    console.log('     npm run load:fha <customObjectId>\n');
    console.log('  2. Cargar solo Hipoteca:');
    console.log('     npm run load:hipoteca <customObjectId>\n');
    console.log('  3. Cargar ambos:');
    console.log('     npm run load:all <fhaCustomObjectId> <hipotecaCustomObjectId>\n');
    process.exit(1);
  }

  const command = args[0];

  console.log('\n🚀 Iniciando proceso de carga a Eloqua...\n');

  // Crear aplicación NestJS sin levantar servidor HTTP
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn', 'log', 'debug', 'verbose'],
  });

  const integrationService = app.get(IntegrationService);

  try {
    if (command === 'fha') {
      const customObjectId = args[1];
      console.log(`📊 Procesando pool FHA -> Custom Object ${customObjectId}\n`);

      const result = await integrationService.processPoolToEloqua('fha', customObjectId);

      console.log('\n✅ Proceso completado exitosamente!\n');
      console.log('📈 Resultados:');
      console.log(`   - Registros procesados: ${result.recordsProcessed}`);
      console.log(`   - Import Definition: ${result.importDefinitionUri}`);
      console.log(`   - Sync Job: ${result.syncJobUri}`);
      console.log(`   - Estado del Sync: ${result.syncStatus?.status}`);
      console.log(`   - Registros sincronizados: ${result.syncStatus?.successfullySyncedRecords || 0}`);
      console.log(`   - Registros fallidos: ${result.syncStatus?.failedSyncedRecords || 0}\n`);

    } else if (command === 'hipoteca') {
      const customObjectId = args[1];
      console.log(`📊 Procesando pool Hipoteca -> Custom Object ${customObjectId}\n`);

      const result = await integrationService.processPoolToEloqua('hipoteca', customObjectId);

      console.log('\n✅ Proceso completado exitosamente!\n');
      console.log('📈 Resultados:');
      console.log(`   - Registros procesados: ${result.recordsProcessed}`);
      console.log(`   - Import Definition: ${result.importDefinitionUri}`);
      console.log(`   - Sync Job: ${result.syncJobUri}`);
      console.log(`   - Estado del Sync: ${result.syncStatus?.status}`);
      console.log(`   - Registros sincronizados: ${result.syncStatus?.successfullySyncedRecords || 0}`);
      console.log(`   - Registros fallidos: ${result.syncStatus?.failedSyncedRecords || 0}\n`);

    } else if (command === 'all') {
      if (args.length < 3) {
        console.log('❌ Error: Debes proporcionar ambos Custom Object IDs');
        console.log('   Uso: npm run load:all <fhaCustomObjectId> <hipotecaCustomObjectId>\n');
        process.exit(1);
      }

      const fhaCustomObjectId = args[1];
      const hipotecaCustomObjectId = args[2];

      console.log(`📊 Procesando ambos pools...\n`);
      console.log(`   - FHA -> Custom Object ${fhaCustomObjectId}`);
      console.log(`   - Hipoteca -> Custom Object ${hipotecaCustomObjectId}\n`);

      // Procesar en paralelo
      const results = await Promise.allSettled([
        integrationService.processPoolToEloqua('fha', fhaCustomObjectId),
        integrationService.processPoolToEloqua('hipoteca', hipotecaCustomObjectId),
      ]);

      console.log('\n✅ Proceso completado!\n');

      // Mostrar resultados de FHA
      console.log('📈 Resultados FHA:');
      if (results[0].status === 'fulfilled') {
        const fhaResult = results[0].value;
        console.log(`   ✓ Registros procesados: ${fhaResult.recordsProcessed}`);
        console.log(`   ✓ Estado del Sync: ${fhaResult.syncStatus?.status}`);
        console.log(`   ✓ Registros sincronizados: ${fhaResult.syncStatus?.successfullySyncedRecords || 0}`);
      } else {
        console.log(`   ✗ Error: ${results[0].reason.message}`);
      }

      // Mostrar resultados de Hipoteca
      console.log('\n📈 Resultados Hipoteca:');
      if (results[1].status === 'fulfilled') {
        const hipotecaResult = results[1].value;
        console.log(`   ✓ Registros procesados: ${hipotecaResult.recordsProcessed}`);
        console.log(`   ✓ Estado del Sync: ${hipotecaResult.syncStatus?.status}`);
        console.log(`   ✓ Registros sincronizados: ${hipotecaResult.syncStatus?.successfullySyncedRecords || 0}`);
      } else {
        console.log(`   ✗ Error: ${results[1].reason.message}`);
      }
      console.log('');

    } else {
      console.log(`❌ Comando desconocido: ${command}`);
      console.log('   Comandos válidos: fha, hipoteca, all\n');
      process.exit(1);
    }

  } catch (error) {
    console.log('\n❌ Error durante el proceso:\n');
    console.error(error.message);
    console.log('');
    process.exit(1);
  } finally {
    await app.close();
  }
}

bootstrap();
