<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;

class CheckUsers extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'app:check-users';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Command description';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $this->info('Users in database:');
        
        $users = \App\Models\User::with('groups')->get();
        
        foreach ($users as $user) {
            $this->line("Name: {$user->name}");
            $this->line("Email: {$user->email}");
            
            if ($user->groups->count() > 0) {
                foreach ($user->groups as $group) {
                    $this->line("  Group: {$group->name} - Role: {$group->pivot->role}");
                }
            } else {
                $this->line("  No groups");
            }
            $this->line('---');
        }
        
        return 0;
    }
}
