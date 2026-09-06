<?php

namespace App\Exceptions;

use Exception;

class InsufficientLotQuantityException extends Exception
{
    public function __construct(string $message = 'Insufficient remaining lot quantity available for this sale.')
    {
        parent::__construct($message);
    }
}
