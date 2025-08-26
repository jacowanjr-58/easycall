<?php

require_once __DIR__ . '/vendor/autoload.php';

use Spatie\TypeScriptTransformer\TypeScriptTransformerConfig;

$config = TypeScriptTransformerConfig::create()
    ->searchingPath(__DIR__ . '/app/Data')
    ->outputFile(__DIR__ . '/resources/js/types/generated.d.ts');

$transformer = new \Spatie\TypeScriptTransformer\TypeScriptTransformer($config);

$transformer->transform();

echo "TypeScript types generated successfully!\n";
