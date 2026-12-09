<?php
declare(strict_types=1);

namespace App\Api;

use App\Http\HttpException;
use App\Http\Request;
use App\Http\Response;
use App\Repository\ProductRepository;
use App\Support\Audit;
use App\Support\Database;

/**
 * The product catalogue.
 *
 * Rates are not editable through the API. They are the agreement with the client, and
 * an account keeps the rate it opened on whatever this table says later — so an edit
 * here would change nothing real and mislead whoever made it.
 */
final class ProductController extends Controller
{
    public function index(Request $request): void
    {
        $this->actor();
        Response::ok(['products' => (new ProductRepository())->all()]);
    }

    /** The public site's product cards. No sign-in, and only what is switched on. */
    public function publicIndex(Request $request): void
    {
        Response::ok(['products' => (new ProductRepository())->publicList()]);
    }

    /** "Put in X for this long and collect Y." Used by the calculator and the open-account form. */
    public function quote(Request $request): void
    {
        $code   = $request->query('product');
        $amount = $request->queryInt('amount') ?? 0;
        $term   = $request->queryInt('term') ?? 0;

        if ($code === null || $amount < 1) {
            throw HttpException::badRequest('Choose a product and an amount.');
        }

        $quote = (new ProductRepository())->quote($code, $term, $amount);
        if ($quote === null) {
            throw HttpException::notFound('That product is not on offer.');
        }
        Response::ok($quote);
    }

    /** Switch a product on or off, reorder it, or reword its public line. Never the rate. */
    public function update(Request $request, string $id): void
    {
        $this->superAdmin();
        $productId = (int) $id;

        foreach (['rate_pct', 'rate', 'terms', 'term_months'] as $forbidden) {
            if ($request->input($forbidden) !== null) {
                throw HttpException::badRequest(
                    'Rates and terms are part of the agreement and cannot be changed here.'
                );
            }
        }

        $data = [];
        if ($request->input('active') !== null) {
            $data['active'] = $request->input('active') ? 1 : 0;
        }
        if ($request->input('blurb') !== null) {
            $data['blurb'] = $request->string('blurb');
        }
        if ($request->input('sort_order') !== null) {
            $data['sort_order'] = $request->requiredInt('sort_order', 0);
        }
        if ($data === []) {
            throw HttpException::badRequest('Nothing to change.');
        }

        Database::update('products', $data, 'id = :id', ['id' => $productId]);
        Audit::log($this->actorId(), 'product.update', 'product:' . $productId, array_keys($data));

        Response::ok((new ProductRepository())->find($productId));
    }
}
