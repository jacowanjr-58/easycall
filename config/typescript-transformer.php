<?php

return [
    /*
     * Directories to search for transformable classes.
     */
    'searching_path' => [
        app_path('Data'),
    ],

    /*
     * Path to the TypeScript output file.
     */
    'output_file' => resource_path('js/types/generated.d.ts'),

    /*
     * The transformers that will be used to transform PHP classes to TypeScript.
     */
    'transformers' => [
        Spatie\TypeScriptTransformer\Transformers\SpatieStateTransformer::class,
        Spatie\TypeScriptTransformer\Transformers\DtoTransformer::class,
        Spatie\TypeScriptTransformer\Transformers\SpatieEnumTransformer::class,
    ],

    /*
     * The transformers that will be used to collect and transform PHP types to TypeScript.
     */
    'collectors' => [
        Spatie\TypeScriptTransformer\Collectors\DefaultCollector::class,
    ],

    /*
     * The default transformer to use when no transformer is found.
     */
    'default_transformer' => Spatie\TypeScriptTransformer\Transformers\DtoTransformer::class,

    /*
     * The default output formatter to use.
     */
    'output_formatter' => null,
];
