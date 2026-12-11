<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\Process\Exception\ProcessFailedException;
use Symfony\Component\Process\Process;

class DeployWebhookController extends Controller
{
    private const WORKING_DIRECTORY = '/home/brce4133/magscene-tools';

    private const EXPECTED_EVENT = 'push';

    private const EXPECTED_REF = 'refs/heads/main';

    /**
     * Commandes fixes, jamais dérivées de la requête entrante.
     */
    private const DEPLOY_COMMANDS = [
        ['git', 'pull', '--ff-only', 'origin', 'main'],
        ['php', 'artisan', 'optimize:clear'],
    ];

    public function __invoke(Request $request): JsonResponse
    {
        $secret = config('services.deploy_webhook.secret') ?? env('DEPLOY_WEBHOOK_SECRET');

        if (! is_string($secret) || $secret === '') {
            report(new \RuntimeException('DEPLOY_WEBHOOK_SECRET is not configured.'));

            return response()->json(['error' => 'Webhook is not configured.'], 500);
        }

        if (! $this->hasValidSignature($request, $secret)) {
            return response()->json(['error' => 'Invalid signature.'], 403);
        }

        if ($request->header('X-GitHub-Event') !== self::EXPECTED_EVENT) {
            return response()->json(['message' => 'Ignored: not a push event.']);
        }

        if ((string) $request->input('ref') !== self::EXPECTED_REF) {
            return response()->json(['message' => 'Ignored: ref is not '.self::EXPECTED_REF.'.']);
        }

        return $this->deploy();
    }

    private function hasValidSignature(Request $request, string $secret): bool
    {
        $signatureHeader = (string) $request->header('X-Hub-Signature-256');

        if (! str_starts_with($signatureHeader, 'sha256=')) {
            return false;
        }

        $expectedSignature = 'sha256='.hash_hmac('sha256', $request->getContent(), $secret);

        return hash_equals($expectedSignature, $signatureHeader);
    }

    private function deploy(): JsonResponse
    {
        foreach (self::DEPLOY_COMMANDS as $command) {
            $process = new Process($command, self::WORKING_DIRECTORY);
            $process->setTimeout(300);

            try {
                $process->mustRun();
            } catch (ProcessFailedException $exception) {
                report($exception);

                return response()->json([
                    'error' => 'Deployment command failed.',
                    'command' => implode(' ', $command),
                ], 500);
            }
        }

        return response()->json(['message' => 'Deployment successful.']);
    }
}
